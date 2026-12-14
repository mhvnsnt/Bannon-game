// src/data/moveClipLink2k26.ts
// The 2K26 move -> animation clip linkage: which animation clip file (and,
// where extracted, which clip record) plays for a given 2K26 move ID.
//
// Plain language throughout: Mars reads these files. The short version:
// every 2K26 move has a number (its move ID). That number IS the animation
// number (the "motion ID"). The game keeps animations in files named after
// number ranges — MotionArea_00023_00028.clips holds motions 23 to 27 — and
// every clip record stamps its own motion number in its header. So linking
// a move to its clip is a lookup, not a guess.
//
// How this was proven (see docs/2k26-clip-link/README.md for the full story):
// - MotionAreaData.jsfb lists 393 number ranges that tile motions 0..65534
//   exactly: no overlaps, no gaps.
// - All 4,543 clip records in the extracted MotionArea files carry a motion
//   number in their header (offset 0x08) that falls inside their own file's
//   range. 100 percent.
// - Entrance/victory clips (CaeAdvanced) are named after their motion
//   ("8407_a_00_wm") and their names hash (FNV-1a) to the clip IDs in the
//   files: 1,634 out of 1,634 names resolve. 100 percent.
// - 8,164 of 8,167 move IDs land inside a motion range. The 3 that don't are
//   65535 (the "no move" marker), 68214 and 100000.
//
// What this module does NOT do: it does not decode clip keyframes (the bone
// movement inside a clip). That is the animation pipeline's job — Aurora's
// Animation Toolchain ships a .clips record parser (clips-codec) that reads
// the keyframe timing, which is where playback starts.

// ---------------------------------------------------------------------------
// Motion areas — the 393 number ranges, as [start, end, areaId] triples.
// The clip file for a range is Animation/Acts/Basic/MotionArea_START_END.clips
// with both numbers zero-padded to 5 digits. Baked in here so the filename
// lookup works with no data file loaded.
// ---------------------------------------------------------------------------

export const MOTION_AREAS_2K26: ReadonlyArray<readonly [number, number, number]> = [
    [0,20,1], [20,21,2], [21,23,3], [23,28,4], [28,154,5], [154,155,632], [155,158,10], [158,160,11], [160,162,12], [162,164,13], [164,168,14], [168,230,15], [230,240,16], [240,290,17], [290,300,18], [300,430,19], [430,440,20], [440,460,21], [460,470,22], [470,491,23], [491,650,24], [650,705,25], [705,740,28], [740,750,30], [750,760,31], [760,975,32], [975,1000,33], [1000,1300,34], [1300,1330,54], [1330,1370,55], [1370,1380,56], [1380,1390,57], [1390,1400,35], [1400,1420,58], [1420,1450,59], [1450,1510,37], [1510,1671,60], [1671,1700,39], [1700,1776,61], [1776,1965,40], [1965,2000,41], [2000,2020,42], [2020,2100,43], [2100,2110,44], [2110,2125,45], [2125,2130,46], [2130,2140,47], [2140,2145,48], [2145,2150,49], [2150,2200,50], [2200,2300,51], [2300,2500,62], [2500,3000,63], [3000,3100,100], [3100,3330,649], [3330,3950,52], [3950,4010,53], [4010,4020,101], [4020,4050,523], [4050,4100,524], [4100,4200,525], [4200,4450,102], [4450,4500,103], [4500,4600,104], [4600,4650,119], [4650,5000,118], [5000,5640,117], [5640,5800,105], [5800,5847,106], [5847,5900,107], [5900,5958,108], [5958,6000,109], [6000,6400,120], [6400,6500,110], [6500,6502,111], [6502,6801,112], [6801,7000,113], [7000,7102,114], [7102,9025,115], [9025,9100,116], [9100,9150,650], [9150,9170,662], [9170,9400,663], [9400,10000,667], [10000,10005,130], [10005,10200,131], [10200,10270,132], [10270,10280,133], [10280,10330,134], [10330,10900,135], [10900,11110,136], [11110,11300,370], [11300,11400,371], [11400,11600,137], [11600,11650,415], [11650,11700,416], [11700,11750,417], [11750,11800,418], [11800,12000,419], [12000,12500,138], [12500,13000,139], [13000,13100,140], [13100,13200,141], [13200,14000,142], [14000,14700,143], [14700,15001,144], [15001,15032,145], [15032,15037,574], [15037,15340,575], [15340,15350,570], [15350,15400,571], [15400,15430,567], [15430,15440,568], [15440,15450,569], [15450,15540,572], [15540,15550,555], [15550,15560,510], [15560,15568,511], [15568,15580,512], [15580,15590,513], [15590,15800,514], [15800,15805,550], [15805,15810,551], [15810,15815,552], [15815,15820,560], [15820,15900,556], [15900,15901,557], [15901,16000,558], [16000,16300,640], [16300,16500,641], [16500,16700,642], [16700,16900,643], [16900,17000,644], [17000,17300,645], [17300,17600,646], [17600,18000,647], [18000,18050,516], [18050,18100,517], [18100,18150,518], [18150,18200,519], [18200,18250,520], [18250,18300,521], [18300,19000,522], [19000,20000,184], [20000,20300,160], [20300,20450,182], [20450,20800,183], [20800,20930,159], [20930,21000,380], [21000,22000,70], [22000,22400,161], [22400,22450,564], [22450,22500,566], [22500,22570,594], [22570,22590,597], [22590,22602,598], [22602,22603,633], [22603,22670,634], [22670,22700,595], [22700,22800,596], [22800,23100,153], [23100,23101,162], [23101,23103,163], [23103,23110,164], [23110,23111,165], [23111,23113,166], [23113,23120,167], [23120,23300,168], [23300,23301,169], [23301,23303,170], [23303,23311,171], [23311,23315,172], [23315,24000,173], [24000,25310,588], [25310,26000,174], [26000,26500,175], [26500,27000,413], [27000,27500,176], [27500,28000,185], [28000,28450,651], [28450,28470,177], [28470,28500,178], [28500,28900,179], [28900,29000,180], [29000,29060,181], [29060,29070,559], [29070,29300,590], [29300,29350,620], [29350,29450,621], [29450,29600,591], [29600,29710,592], [29710,30000,593], [30000,31000,200], [31000,31050,201], [31050,32000,202], [32000,32060,622], [32060,32070,623], [32070,32300,624], [32300,32350,625], [32350,32400,626], [32400,32600,627], [32600,32710,628], [32710,33000,629], [33000,33200,203], [33200,33301,578], [33301,33303,204], [33303,33309,205], [33309,33400,206], [33400,33500,577], [33500,33602,207], [33602,33850,208], [33850,33901,209], [33901,34000,210], [34000,34100,211], [34100,34400,212], [34400,34700,213], [34700,35002,664], [35002,36034,214], [36034,36042,215], [36042,36800,216], [36800,36808,217], [36808,36809,218], [36809,36810,219], [36810,37000,220], [37000,37500,221], [37500,37550,223], [37550,37600,224], [37600,37700,225], [37700,37750,226], [37750,37800,227], [37800,38000,228], [38000,38030,230], [38030,38040,231], [38040,39900,232], [39900,40000,599], [40000,40124,240], [40124,40129,241], [40129,40200,242], [40200,40300,527], [40300,40500,665], [40500,40550,243], [40550,40600,244], [40600,40700,245], [40700,40720,246], [40720,40730,148], [40730,40800,573], [40800,40900,247], [40900,41000,268], [41000,41050,248], [41050,41100,249], [41100,41150,250], [41150,41200,251], [41200,41250,252], [41250,42000,267], [42000,42100,253], [42100,42150,254], [42150,42200,255], [42200,42250,256], [42250,42300,257], [42300,42350,258], [42350,42400,259], [42400,42450,260], [42450,42550,261], [42550,42850,414], [42850,42900,576], [42900,43000,553], [43000,43050,262], [43050,43051,263], [43051,43100,266], [43100,43150,264], [43150,43500,269], [43500,44300,265], [44300,45000,652], [45000,45045,270], [45045,45071,290], [45071,45100,562], [45100,45190,291], [45190,45200,271], [45200,45230,284], [45230,45250,561], [45250,45280,272], [45280,45300,563], [45300,45340,273], [45340,45350,587], [45350,45400,274], [45400,45450,275], [45450,45500,276], [45500,45540,277], [45540,45550,278], [45550,45590,279], [45590,45600,280], [45600,45650,281], [45650,45690,282], [45690,45700,636], [45700,45800,283], [45800,45900,285], [45900,45950,638], [45950,50000,639], [50000,50369,299], [50369,50375,500], [50375,50990,300], [50990,51000,501], [51000,51300,301], [51300,51400,302], [51400,51450,303], [51450,51500,630], [51500,52000,600], [52000,52050,304], [52050,52100,305], [52100,52150,306], [52150,52200,307], [52200,52250,308], [52250,52500,309], [52500,52600,658], [52600,52650,310], [52650,52700,311], [52700,52750,312], [52750,53000,313], [53000,53050,314], [53050,53100,315], [53100,53150,316], [53150,53500,317], [53500,53950,659], [53950,54000,318], [54000,54100,319], [54100,54250,320], [54250,54500,321], [54500,54600,322], [54600,55000,631], [55000,55100,323], [55100,55200,324], [55200,55500,325], [55500,55600,326], [55600,55700,327], [55700,55800,328], [55800,55999,329], [55999,56000,330], [56000,56051,331], [56051,56100,332], [56100,56150,333], [56150,56200,334], [56200,56250,335], [56250,56300,336], [56300,56350,337], [56350,56400,430], [56400,56500,601], [56500,56900,648], [56900,57000,515], [57000,58000,338], [58000,58050,339], [58050,58100,349], [58100,58150,351], [58150,58200,352], [58200,58250,353], [58250,58300,355], [58300,58350,356], [58350,58400,358], [58400,58500,554], [58500,58650,579], [58650,58700,580], [58700,58750,581], [58750,58800,582], [58800,58850,583], [58850,58900,584], [58900,58950,585], [58950,59000,586], [59000,59050,668], [59050,59100,669], [59100,59200,401], [59200,59800,402], [59800,60000,403], [60000,60050,404], [60050,60100,405], [60100,60150,406], [60150,60170,635], [60170,60190,637], [60190,60300,407], [60300,60350,408], [60350,60360,409], [60360,60375,660], [60375,60470,653], [60470,60486,654], [60486,60500,661], [60500,60550,655], [60550,60560,656], [60560,61000,657], [61000,62000,410], [62000,62201,412], [62201,62205,421], [62205,62300,425], [62300,63101,426], [63101,64199,411], [64199,65535,420],
];

/** The clip file that holds a motion, or null when the motion is outside every range. */
export function clipFileForMotionId(motionId: number): string | null {
    for (const [start, end] of MOTION_AREAS_2K26) {
        if (motionId >= start && motionId < end) {
            const pad = (n: number): string => String(n).padStart(5, '0');
            return `Animation/Acts/Basic/MotionArea_${pad(start)}_${pad(end)}.clips`;
        }
    }
    return null;
}

/** The motion area a motion belongs to, or null when it belongs to none. */
export function motionAreaForMotionId(motionId: number): { areaId: number; start: number; end: number } | null {
    for (const [start, end, areaId] of MOTION_AREAS_2K26) {
        if (motionId >= start && motionId < end) return { areaId, start, end };
    }
    return null;
}

// ---------------------------------------------------------------------------
// Clip name IDs — the FNV-1a 64-bit hash of the lowercased clip name.
// This is how a clip name ("8407_a_00_wm") becomes the ID stamped on its
// clip record. Reimplemented from Aurora's clips-layout.js clipNameId
// (AuroraForge NT100 2.1.14, Animation Toolchain) — standard FNV-1a.
// ---------------------------------------------------------------------------

/** FNV-1a 64 of the lowercased name, as a "0x..." hex string like the parsers print. */
export function clipNameId(name: string): string {
    let value = 0xcbf29ce484222325n;
    const bytes = new TextEncoder().encode(name.toLowerCase());
    for (const byte of bytes) {
        value ^= BigInt(byte);
        value = BigInt.asUintN(64, value * 0x100000001b3n);
    }
    return `0x${value.toString(16).toUpperCase().padStart(16, '0')}`;
}

// ---------------------------------------------------------------------------
// Linkage data — the shape of assets/moves/2k26/move-clip-linkage.json.
// One entry per 2K26 move ID (8,167 of them). The moveset library
// (SPEC section 4) joins on move_id: its `animation.clip_ref` takes the
// clip_id here, and `animation.clip_file` takes the file.
// ---------------------------------------------------------------------------

/** How solid the link is. */
export type ClipLinkStatus =
    /** The clip file is extracted and at least one clip record for this motion was parsed. */
    | 'verified'
    /** No extracted MotionArea clip, but a CaeAdvanced .adefs/.clips pair names this motion's clips. */
    | 'cae-only'
    /** The clip file is named by the range rule (and sits in the bakedfile01/03 CAK catalogs) but is not extracted yet. */
    | 'file-known'
    /** No clip file: the move ID is outside the motion-number space (65535, 68214, 100000). */
    | 'unlinked';

/** One clip record inside a .clips file, as parsed by Aurora's clips-layout reader. */
export interface ClipRecordRef {
    /** The clip's ID: FNV-1a 64 of its lowercased name, "0x..." hex. */
    clip_id: string;
    /** Which extracted file holds it, e.g. "bakedfile01/Animation/Acts/Basic/MotionArea_00023_00028.clips". */
    file: string;
    /** Record number inside that file. */
    index: number;
    /** Length in frames at 60fps. */
    frames: number;
    /** Frames per second (60 for every 2K26 clip seen so far). */
    fps: number;
    /** How many bone tracks the clip moves. */
    tracks: number;
    /** Record size in bytes. */
    length: number;
}

/** A named clip from a CaeAdvanced .adefs file (entrances/victories). */
export interface CaeClipRef extends ClipRecordRef {
    /** The clip's real name, e.g. "8407_a_00_wm". */
    name: string;
    /** The .adefs state that plays it, e.g. "8407_0_0_0_0". */
    state: string;
    /** Last frame in the .adefs state (frames here is end_frame + 1). */
    end_frame: number;
    /** body = the wrestler, facial = the face, camera = the camera, object = a prop. */
    kind: 'body' | 'facial' | 'camera' | 'object';
}

export interface MoveClipLink {
    move_id: number;
    /** Display names from CAMMoveData (a move ID can carry several records/variants). */
    names: string[];
    /** How many CAMMoveData records share this move ID. */
    cam_records: number;
    /** CAMMoveData record numbers (into the 14,999-record table). */
    record_indices: number[];
    /** The motion area this move falls in (absent when unlinked). */
    area?: { areaId: number; start: number; end: number };
    /** The .clips file that holds this motion (absent when unlinked). */
    clip_file?: string;
    /** Which CAK archives contain that file, from the CAK catalogs. */
    clip_file_caks?: string[];
    status: ClipLinkStatus;
    /** Clip records for this motion, parsed from the extracted files (verified only). */
    clips?: ClipRecordRef[];
    /** Extracted files holding this motion's clips (verified only). */
    clip_files?: string[];
    /** CaeAdvanced named clips for this motion, when a 1XXXXXX pair exists. */
    cae?: {
        stem: string;
        adefs_file: string;
        clips_file: string;
        named_clips: CaeClipRef[];
    };
}

/** The whole linkage file: move ID (as a string key) -> link. */
export type MoveClipLinkage = Record<string, MoveClipLink>;

/** Look a move up by its 2K26 move ID. Returns null when the move has no entry. */
export function getMoveClipLink(linkage: MoveClipLinkage, moveId: number): MoveClipLink | null {
    return linkage[String(moveId)] ?? null;
}

/** Every clip record for a move (verified clips first, then CaeAdvanced named clips). */
export function getClipsForMove(linkage: MoveClipLinkage, moveId: number): ClipRecordRef[] {
    const link = getMoveClipLink(linkage, moveId);
    if (!link) return [];
    const out: ClipRecordRef[] = [...(link.clips ?? [])];
    if (link.cae) out.push(...link.cae.named_clips);
    return out;
}

/** True when the move has at least one clip record actually parsed from an extracted file. */
export function moveHasExtractedClip(linkage: MoveClipLinkage, moveId: number): boolean {
    const link = getMoveClipLink(linkage, moveId);
    if (!link) return false;
    return (link.clips?.length ?? 0) > 0 || (link.cae?.named_clips.length ?? 0) > 0;
}
