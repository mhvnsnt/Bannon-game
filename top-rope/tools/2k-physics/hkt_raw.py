# Decode Havok TAG0 items' raw fields using offsets from hkt_items output.
# hkHalf16 = top 16 bits of an IEEE float32 (Havok's half). hkUFloat8 left raw.
import json,struct,sys
def data_start(b):
    i=b.find(b'DATA'); return i+4
def half(b,o): return struct.unpack('<f',b'\0\0'+b[o:o+2])[0]
def f(b,o): return struct.unpack('<f',b[o:o+4])[0]
def u8(b,o): return b[o]
def u32(b,o): return struct.unpack('<I',b[o:o+4])[0]
