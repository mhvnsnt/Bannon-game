#!/usr/bin/env python3
"""hkt_read.py — read-only Havok binary tagfile (TAG0) reader, Python 3.

Re-implemented from the TAG0 container grammar documented in
blueskythlikesclouds/TagTools TagTools.py (reader core, lines 116-460),
which targets Havok 2015/2016 tagfiles. This reader:
  - accepts ANY SDKV version string (records it; 2K26 files are 20250100)
  - reads the type table FROM THE FILE (TSTR/TNAM/TBOD), so 2025.1
    hknp* classes work without an external type database
  - dumps the root object tree + the full type table as JSON

Usage: python3 hkt_read.py <file.hkt> [out.json]
Exit 0 = fully parsed. On failure it prints the section/offset where
parsing stopped (diagnostic value for a format-drift finding).
"""
import struct, sys, json

SUB_VOID, SUB_INVALID, SUB_BOOL, SUB_STRING, SUB_INT, SUB_FLOAT = 0x0, 0x1, 0x2, 0x3, 0x4, 0x5
SUB_POINTER, SUB_CLASS, SUB_ARRAY, SUB_TUPLE = 0x6, 0x7, 0x8, 0x28
TYPE_MASK = 0xff
IS_SIGNED = 0x200
F_SUBTYPE, F_POINTER, F_VERSION, F_BYTESIZE = 0x1, 0x2, 0x4, 0x8
F_ABSTRACT, F_MEMBERS, F_INTERFACES, F_UNKNOWN = 0x10, 0x20, 0x40, 0x80

class TagError(Exception):
    pass

class TagSubType:
    Int8, Int16, Int32, Int64 = 0x2000, 0x4000, 0x8000, 0x10000

class TagMember:
    __slots__ = ("name", "flags", "byteOffset", "typ")
    def __init__(self):
        self.name = ""; self.flags = 0; self.byteOffset = 0; self.typ = None

class TagTemplate:
    __slots__ = ("name", "value")
    def __init__(self, name="v", value=0):
        self.name = name; self.value = value
    @property
    def is_type(self):
        return self.name.startswith("t")

class TagType:
    __slots__ = ("name", "templates", "parent", "flags", "subTypeFlags",
                 "pointer", "version", "byteSize", "alignment",
                 "abstractValue", "members", "interfaces", "hsh")
    def __init__(self, name=""):
        self.name = name; self.templates = []; self.parent = None
        self.flags = 1; self.subTypeFlags = 0; self.pointer = None
        self.version = 0; self.byteSize = 0; self.alignment = 0
        self.abstractValue = 0; self.members = []; self.interfaces = []
        self.hsh = 0
    @property
    def super_type(self):
        t = self
        while not (t.flags & F_SUBTYPE):
            t = t.parent
            if t is None:
                return self
        return t
    @property
    def sub_type(self):
        # 2025.1 sets bit 0x80 on the subtype byte for hkStringPtr
        # (0x83 = String + 0x80); 2016 files never set it. Mask it off:
        # the low 7 bits are the TagTools subtype.
        return self.subTypeFlags & 0x7F
    def all_members(self):
        if self.parent is not None:
            yield from self.parent.all_members()
        yield from self.members
    @property
    def tuple_size(self):
        return self.subTypeFlags >> 8

class TagObject:
    __slots__ = ("value", "typ")
    def __init__(self, value, typ):
        self.value = value; self.typ = typ

class TagItem:
    __slots__ = ("typ", "offset", "count", "is_ptr", "value")
    def __init__(self):
        self.typ = None; self.offset = 0; self.count = 0
        self.is_ptr = False; self.value = None

class Section:
    """[u32 BE size][4-byte sig][payload]; size field = (raw & 0x3FFFFFFF) - 8."""
    def __init__(self, r, *sigs):
        self.r = r
        start = r.f.tell()
        raw = r.read_fmt(">I")
        self.size = (raw & 0x3FFFFFFF) - 8
        self.offset = start + 8
        self.signature = r.f.read(4).decode("ascii", "replace")
        if sigs and self.signature not in sigs:
            raise TagError(f"@{start}: invalid section signature, expected "
                           f"{'/'.join(sigs)}, got {self.signature!r}")
        self.end_pos = self.offset + self.size
    def __enter__(self):
        return self
    def __exit__(self, *a):
        # TagTools semantics: leaving a section seeks past its payload.
        self.r.f.seek(self.end_pos)
        return False

class TagReader:
    def __init__(self, path):
        self.path = path
        self.f = open(path, "rb")
        self.data_offset = 0
        self.types = []
        self.items = []
        self.sdk_version = None
        self.warnings = []
        self._read_root()

    def close(self):
        self.f.close()

    # -- low-level --
    def read_fmt(self, fmt):
        n = struct.calcsize(fmt)
        data = self.f.read(n)
        if len(data) != n:
            raise TagError(f"@{self.f.tell()}: short read ({len(data)} of {n} for {fmt})")
        v = struct.unpack(fmt, data)
        return v[0] if len(v) == 1 else v

    def read_packed(self):
        """Variable-length integer — the havok-formats Cursor::packed scheme
        (TagTools' version is wrong for first bytes >= 0xE8: those are
        5-byte forms, not 4-byte)."""
        first = self.read_fmt("B")
        if first <= 0x7F:
            remaining, mask = 0, 0x7F
        elif first <= 0xBF:
            remaining, mask = 1, 0x3F
        elif first <= 0xDF:
            remaining, mask = 2, 0x1F
        elif first <= 0xE7:
            remaining, mask = 3, 7
        elif first <= 0xEF:
            remaining, mask = 4, 7
        elif first <= 0xF7:
            remaining, mask = 7, 7
        elif first == 0xF8:
            remaining, mask = 5, 0
        elif first == 0xF9:
            remaining, mask = 8, 0
        else:
            raise TagError(f"@{self.f.tell()}: reserved packed integer prefix 0x{first:02x}")
        value = first & mask
        for _ in range(remaining):
            value = (value << 8) | self.read_fmt("B")
        return value

    @staticmethod
    def fmt_str(flags, signed=False):
        if flags & TagSubType.Int8:
            s = "B"
        elif flags & TagSubType.Int16:
            s = "<H"
        elif flags & TagSubType.Int32:
            s = "<I"
        elif flags & TagSubType.Int64:
            s = "<q"
        else:
            raise TagError(f"unknown int width flags 0x{flags:x}")
        return s.lower() if (flags & IS_SIGNED or signed) else s

    # -- sections --
    def _read_root(self):
        with Section(self, "TAG0", "TCM0") as root:
            sig = root.signature
            if sig == "TAG0":
                with Section(self, "SDKV") as s:
                    self.sdk_version = self.f.read(8).decode("ascii", "replace")
                with Section(self, "DATA") as d:
                    self.data_offset = d.offset
                self._read_type_section()
                self._read_index_section()
            else:  # TCM0 compendium
                raise TagError("TCM0 compendium file, not a TAG0 object file")

    def _read_type_section(self):
        with Section(self, "TYPE", "TCRF") as t1:
            if t1.signature == "TCRF":
                raise TagError("external compendium reference (TCRF); not self-contained")
            with Section(self, "TPTR"):
                pass
            with Section(self, "TSTR", "TST1") as t3:
                raw = self.f.read(t3.size)
                type_strings = [s.decode("ascii", "replace")
                                for s in raw.split(b"\0")]
            with Section(self, "TNAM", "TNA1") as t4:
                type_count = self.read_packed()
                self.types = [None] + [TagType() for _ in range(type_count - 1)] \
                    if type_count else [None]
                # NOTE: TagTools allocates typeCount entries with [0]=None;
                # type indices in TNAM/TBOD are 1-based over that array.
                if len(self.types) != type_count:
                    self.types = [None] + [TagType() for _ in range(type_count - 1)]
                for typ in self.types[1:]:
                    typ.name = type_strings[self.read_packed()]
                    for _ in range(self.read_packed()):
                        tmpl = TagTemplate(type_strings[self.read_packed()],
                                           self.read_packed())
                        if tmpl.is_type:
                            tmpl.value = self.types[tmpl.value]
                        typ.templates.append(tmpl)
            with Section(self, "FSTR", "FST1") as t5:
                raw = self.f.read(t5.size)
                field_strings = [s.decode("ascii", "replace")
                                 for s in raw.split(b"\0")]
            with Section(self, "TBOD", "TBDY") as t6:
                while self.f.tell() < t6.end_pos:
                    ti = self.read_packed()
                    if ti == 0:
                        continue
                    typ = self.types[ti]
                    typ.parent = self.types[self.read_packed()]
                    typ.flags = self.read_packed()
                    if typ.flags & F_SUBTYPE:
                        typ.subTypeFlags = self.read_packed()
                    if typ.flags & F_POINTER and typ.subTypeFlags & 0xF >= 6:
                        typ.pointer = self.types[self.read_packed()]
                    if typ.flags & F_VERSION:
                        typ.version = self.read_packed()
                    if typ.flags & F_BYTESIZE:
                        typ.byteSize = self.read_packed()
                        # alignment word: low 12 bits = alignment, bits 12-15
                        # = requested alignment (havok-formats types.rs)
                        raw_align = self.read_packed()
                        typ.alignment = raw_align & 0xFFF
                    if typ.flags & F_ABSTRACT:
                        typ.abstractValue = self.read_packed()
                    if typ.flags & F_MEMBERS:
                        for _ in range(self.read_packed()):
                            m = TagMember()
                            m.name = field_strings[self.read_packed()]
                            m.flags = self.read_packed()
                            m.byteOffset = self.read_packed()
                            m.typ = self.types[self.read_packed()]
                            typ.members.append(m)
                    if typ.flags & F_INTERFACES:
                        n = self.read_packed()
                        typ.interfaces = [(self.types[self.read_packed()],
                                           self.read_packed()) for _ in range(n)]
                    if typ.flags & F_UNKNOWN:
                        self.warnings.append(
                            f"type {typ.name}: flag 0x80 set (unknown) — continuing")
            with Section(self, "THSH") as t7:
                for _ in range(self.read_packed()):
                    ti = self.read_packed()
                    self.types[ti].hsh = self.read_fmt("<I")
            with Section(self, "TPAD"):
                pass

    def _read_index_section(self):
        with Section(self, "INDX"):
            with Section(self, "ITEM") as t2:
                while self.f.tell() < t2.end_pos:
                    item = TagItem()
                    flag = self.read_fmt("<I")
                    item.typ = self.types[flag & 0xFFFFFF]
                    item.is_ptr = bool(flag & 0x10000000)
                    item.offset = self.data_offset + self.read_fmt("<I")
                    item.count = self.read_fmt("<I")
                    self.items.append(item)
            with Section(self, "PTCH"):
                pass

    # -- objects --
    def read_object(self, typ, offset=0):
        if offset == 0:
            offset = self.f.tell()
        else:
            self.f.seek(offset)
        org = typ
        typ = typ.super_type
        st = typ.sub_type
        if st == SUB_BOOL:
            value = self.read_fmt(self.fmt_str(typ.subTypeFlags)) > 0
        elif st == SUB_STRING:
            chars = self.read_item_ptr()
            vals = [c.value for c in chars]
            if vals and vals[-1] == 0:
                vals = vals[:-1]
            value = bytes(vals).decode("utf-8", "replace")
        elif st == SUB_INT:
            value = self.read_fmt(self.fmt_str(typ.subTypeFlags))
        elif st == SUB_FLOAT:
            value = self.read_fmt("<f")
        elif st == SUB_POINTER:
            value = self.read_item_ptr()
            if len(value) == 1:
                value = value[0]
        elif st == SUB_CLASS:
            value = {m.name: self.read_object(m.typ, offset + m.byteOffset)
                     for m in typ.all_members()}
        elif st == SUB_ARRAY:
            value = self.read_item_ptr()
        elif st == SUB_TUPLE:
            value = tuple(self.read_object(typ.pointer,
                                           offset + i * typ.pointer.super_type.byteSize)
                          for i in range(typ.tuple_size))
        else:
            raise TagError(f"@{offset}: unhandled subtype 0x{st:x} for type {typ.name}")
        self.f.seek(offset + typ.byteSize)
        return TagObject(value, org)

    def read_item_ptr(self):
        idx = self.read_fmt("<I")
        if idx == 0:
            return []
        item = self.items[idx]
        if item.value is None:
            item.value = [self.read_object(item.typ,
                                           item.offset + i * item.typ.super_type.byteSize)
                          for i in range(item.count)]
        return item.value

    def get_object(self, index):
        item = self.items[index + 1]
        if item.typ is None:
            return None
        if item.value is None:
            item.value = [self.read_object(item.typ,
                                           item.offset + i * item.typ.super_type.byteSize)
                          for i in range(item.count)]
        return item.value[0]

    def get_type(self, name):
        for t in self.types[1:]:
            if t and t.name == name:
                return t
        return None

# -- JSON conversion --
def unwrap(obj, depth=0):
    if depth > 64:
        return "<max-depth>"
    if isinstance(obj, TagObject):
        v = obj.value
        if isinstance(v, dict):
            out = {"__type__": obj.typ.name if obj.typ else None}
            for k, val in v.items():
                out[k] = unwrap(val, depth + 1)
            return out
        return unwrap(v, depth + 1)
    if isinstance(obj, dict):
        return {k: unwrap(v, depth + 1) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [unwrap(v, depth + 1) for v in obj]
    if isinstance(obj, float):
        return obj
    return obj

def type_table_json(reader):
    out = []
    for i, t in enumerate(reader.types):
        if t is None:
            continue
        out.append({
            "index": i, "name": t.name,
            "parent": t.parent.name if t.parent else None,
            "flags": t.flags, "subTypeFlags": t.subTypeFlags,
            "subType": t.sub_type,
            "pointer": t.pointer.name if t.pointer else None,
            "version": t.version, "byteSize": t.byteSize,
            "alignment": t.alignment,
            "templates": [{"name": tm.name,
                           "value": tm.value.name if isinstance(tm.value, TagType)
                                    else tm.value}
                          for tm in t.templates],
            "members": [{"name": m.name, "flags": m.flags,
                         "byteOffset": m.byteOffset,
                         "type": m.typ.name if m.typ else None}
                        for m in t.members],
        })
    return out

def main():
    if len(sys.argv) < 2:
        print("usage: hkt_read.py <file.hkt> [out.json]", file=sys.stderr)
        return 2
    path, outp = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None
    r = TagReader(path)
    try:
        root = r.get_object(0)
        doc = {
            "file": path, "sdk_version": r.sdk_version,
            "type_count": len(r.types) - 1, "item_count": len(r.items),
            "warnings": r.warnings,
            "root_type": root.typ.name if root else None,
            "root": unwrap(root),
            "type_table": type_table_json(r),
        }
        text = json.dumps(doc, indent=1, ensure_ascii=False)
        if outp:
            with open(outp, "w") as f:
                f.write(text)
            print(f"OK {path}: sdk={r.sdk_version} types={len(r.types)-1} "
                  f"items={len(r.items)} root={doc['root_type']} "
                  f"warnings={len(r.warnings)} -> {outp}")
        else:
            print(text)
        return 0
    finally:
        r.close()

if __name__ == "__main__":
    sys.exit(main())
