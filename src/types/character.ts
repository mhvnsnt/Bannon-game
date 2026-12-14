// src/types/character.ts
import { FCreationSaveProfile, FEquippedItem, InjuryPersistence } from '../data/schemas';
import { createDefaultMoveset, MovesetState } from '../data/moveset2k';
import type { PartSlot } from '../data/model_sources';
import {
    DEFAULT_CAW2K26_EYELASHES,
    DEFAULT_CAW2K26_HAIR,
    DEFAULT_CAW2K26_TEETH,
    type Caw2k26ProfileBlock,
} from '../data/caw2k26';

export interface BodySliders {
    headSize: number;
    neck: number;
    shoulders: number;
    arms: number;
    chest: number;
    waist: number;
    hips: number;
    legs: number;
    height: number;
    muscleWeight: number; // bone-scale driven
    armLength?: number;
    legLength?: number;
    // 2K26's split regions (PS-8): 2K26 morphs the back, buttocks, upper
    // and lower arms and legs separately. Optional, default 50 — old
    // profiles without them keep loading.
    back?: number;
    buttocks?: number;
    armsUpper?: number;
    armsLower?: number;
    legsUpper?: number;
    legsLower?: number;
}

export interface FaceCustomization {
    headShape: Record<string, number>;
    eyes: { shape: number; size: number; color: string; spacing: number };
    nose?: { width: number; height: number };
    mouth?: { width: number; lipThickness: number };
    teeth: string;
    eyelashes: string;
    makeupLayers: FEquippedItem[];
    paintLayers: FEquippedItem[]; // layered, UV-masked, color/opacity per layer
    scars: string[];
    blemishes: string[];
}

export interface ClothingSlots {
    headwear?: FEquippedItem[];
    upperBody: FEquippedItem[];
    lowerBody: FEquippedItem[];
    footwear?: FEquippedItem[];
}

/** One extra attire slot (Ring 2, Entrance 1, Entrance 2). Slot 1 (Ring
 * Attire 1) stays as the profile's own clothing — this only holds slots 2-4. */
export interface AttireSlotData {
    clothing: ClothingSlots;
    accessories?: FEquippedItem[];
}

export interface SuperstarProfile {
    id: string;
    name: string;
    bodyTemplate: string;
    bodySliders: BodySliders;
    pose: string;
    face: FaceCustomization;
    hair: { style: FEquippedItem; facialHair: FEquippedItem };
    torso: { base: FEquippedItem; accessories: FEquippedItem[] };
    masks: FEquippedItem[];
    clothing: ClothingSlots;
    accessories: FEquippedItem[]; // wrist/knee/elbow gear
    traits?: string[]; // Persistent personality / behavioral traits
    injuries?: InjuryPersistence; // Limb injury damage history and modifiers
    /** The wrestler's full 2K moveset: slots, combos, signatures, finishers,
     * paybacks, and AI settings. Optional — older profiles without one get
     * the default moveset when they load. */
    moveset?: MovesetState;
    /** Extra attire slots 2-4 (Ring 2, Entrance 1, Entrance 2). Slot 1 stays
     * as this profile's own clothing. */
    extraAttires?: {
        entrance1?: AttireSlotData;
        ring2?: AttireSlotData;
        entrance2?: AttireSlotData;
    };
    /** The wrestler's bio — a few plain lines about who they are. */
    bio?: string;
    /** Alternate personas (WWE-style: a different look and moveset under the
     * same wrestler). Each persona points at an attire label and a moveset. */
    personas?: { id: string; name: string; attireLabel: string; movesetId: string }[];
    /** Whole-model body per attire slot (frontend lane): a rigged imported
     * GLB used as the whole body for that slot — any roster character's
     * model, any source game. Absent/null = the profile's own sculpted
     * body. */
    attireModels?: Partial<Record<'ring1' | 'entrance1' | 'ring2' | 'entrance2', string | null>>;
    /** Mixed parts across games (frontend lane): part slot -> part reference
     * ("<glb>#<node>" or "<glb>" when the whole file is the part). Only
     * Pantera's tail exists in-repo today; parts drop in as the full-pull
     * lane delivers them. */
    mixedParts?: Partial<Record<PartSlot, string | null>>;
    /** The 2K26 creation block (PS-8): body detail + body art + face/hair
     * extras + per-part placement offsets. Optional — old profiles without
     * it just have no 2K26 extras. */
    caw2k26?: Caw2k26ProfileBlock;
}

export class SuperstarSerializer {
    static toSaveProfile(profile: SuperstarProfile): FCreationSaveProfile {
        const sliderValues: Record<string, number> = {
            headSize: profile.bodySliders.headSize,
            neck: profile.bodySliders.neck,
            shoulders: profile.bodySliders.shoulders,
            arms: profile.bodySliders.arms,
            chest: profile.bodySliders.chest,
            waist: profile.bodySliders.waist,
            hips: profile.bodySliders.hips,
            legs: profile.bodySliders.legs,
            height: profile.bodySliders.height,
            muscleWeight: profile.bodySliders.muscleWeight,
            armLength: profile.bodySliders.armLength || 0,
            legLength: profile.bodySliders.legLength || 0,
            back: profile.bodySliders.back ?? 50,
            buttocks: profile.bodySliders.buttocks ?? 50,
            armsUpper: profile.bodySliders.armsUpper ?? 50,
            armsLower: profile.bodySliders.armsLower ?? 50,
            legsUpper: profile.bodySliders.legsUpper ?? 50,
            legsLower: profile.bodySliders.legsLower ?? 50,
            eyeShape: profile.face.eyes.shape,
            eyeSize: profile.face.eyes.size,
            eyeSpacing: profile.face.eyes.spacing,
            jawWidth: profile.face.headShape.jawWidth || 50,
            chinSize: profile.face.headShape.chinSize || 50,
            noseWidth: profile.face.nose?.width || 0,
            noseHeight: profile.face.nose?.height || 0,
            mouthWidth: profile.face.mouth?.width || 0,
            lipThickness: profile.face.mouth?.lipThickness || 0
        };

        // Face details that live as plain strings on the profile (teeth,
        // eyelashes, scars, blemishes) ride in EquippedItems as plain
        // white items so they survive the round trip — the loader picks
        // them back up by prefix below. The legacy values ('clean',
        // 'standard') are not part ids and stay out. (Inline instead of
        // layers.ts's makeItem: this module can't import it without
        // a cycle — layers.ts imports this file's types.)
        const asItem = (id: string): FEquippedItem => ({
            ItemID: id,
            LayerOrder: 1,
            ColorOverride: { r: 1, g: 1, b: 1, a: 1 },
            Opacity: 1,
        });
        const faceDetailItems: FEquippedItem[] = [
            ...(profile.face.teeth?.startsWith('teeth_') ? [asItem(profile.face.teeth)] : []),
            ...(profile.face.eyelashes?.startsWith('lash_') ? [asItem(profile.face.eyelashes)] : []),
            ...(profile.face.scars ?? []).map(asItem),
            ...(profile.face.blemishes ?? []).map(asItem),
        ];

        const equippedItems: FEquippedItem[] = [
            ...(profile.face.makeupLayers || []),
            ...(profile.face.paintLayers || []),
            ...faceDetailItems,
            profile.hair?.style,
            profile.hair?.facialHair,
            profile.torso?.base,
            ...(profile.torso?.accessories || []),
            ...(profile.masks || []),
            ...(profile.clothing?.headwear || []),
            ...(profile.clothing?.upperBody || []),
            ...(profile.clothing?.lowerBody || []),
            ...(profile.clothing?.footwear || []),
            ...(profile.accessories || [])
        ].filter(Boolean) as FEquippedItem[];

        // MovesetSlots mirrors the filled slots (flat map, for anything that
        // only reads slotId -> moveId); the full moveset rides in Moveset.
        const movesetSlots: Record<string, string> = {};
        if (profile.moveset) {
            for (const [slotId, moveId] of Object.entries(profile.moveset.slots)) {
                if (moveId) movesetSlots[slotId] = moveId;
            }
        }

        return {
            ProfileID: profile.id,
            SuperstarName: profile.name,
            BodyTemplate: profile.bodyTemplate,
            SliderValues: sliderValues,
            EquippedItems: equippedItems,
            MovesetSlots: movesetSlots,
            PoseID: profile.pose || 'pose_ready',
            SubTraits: profile.traits || [],
            Injuries: profile.injuries || { head: 0, torso: 0, leftArm: 0, rightArm: 0, leftLeg: 0, rightLeg: 0 },
            Moveset: profile.moveset,
            ExtraAttires: profile.extraAttires,
            Bio: profile.bio,
            Personas: profile.personas,
            AttireModels: profile.attireModels,
            MixedParts: profile.mixedParts,
            Caw2k26: profile.caw2k26,
            EyeColor: profile.face.eyes.color,
        };
    }

    static toJson(profile: SuperstarProfile): string {
        return JSON.stringify(this.toSaveProfile(profile));
    }

    static fromSaveProfile(save: FCreationSaveProfile): SuperstarProfile {
        const getSlider = (key: string, def: number) => save.SliderValues?.[key] ?? def;

        const bodySliders: BodySliders = {
            headSize: getSlider('headSize', 50),
            neck: getSlider('neck', 50),
            shoulders: getSlider('shoulders', 50),
            arms: getSlider('arms', 50),
            chest: getSlider('chest', 50),
            waist: getSlider('waist', 50),
            hips: getSlider('hips', 50),
            legs: getSlider('legs', 50),
            height: getSlider('height', 185),
            muscleWeight: getSlider('muscleWeight', 80),
            armLength: getSlider('armLength', 0),
            legLength: getSlider('legLength', 0),
            back: getSlider('back', 50),
            buttocks: getSlider('buttocks', 50),
            armsUpper: getSlider('armsUpper', 50),
            armsLower: getSlider('armsLower', 50),
            legsUpper: getSlider('legsUpper', 50),
            legsLower: getSlider('legsLower', 50)
        };

        const items = save.EquippedItems || [];
        const findItem = (prefix: string, def: any) => items.find(item => item.ItemID.startsWith(prefix)) || def;
        const filterItems = (prefixes: string[]) => items.filter(item => prefixes.some(p => item.ItemID.startsWith(p)));

        // Moveset: prefer the full saved moveset. Older saves only have the
        // flat MovesetSlots map — lay those assignments over a default
        // moveset so nothing saved is lost. Saves with neither get the
        // default moveset.
        let moveset: MovesetState;
        if (save.Moveset && save.Moveset.version === 1) {
            moveset = save.Moveset;
        } else {
            moveset = createDefaultMoveset();
            const flat = save.MovesetSlots || {};
            for (const [slotId, moveId] of Object.entries(flat)) {
                if (slotId in moveset.slots && moveId) moveset.slots[slotId] = moveId;
            }
        }

        return {
            id: save.ProfileID,
            name: save.SuperstarName || 'Saved Superstar',
            bodyTemplate: save.BodyTemplate || 'heavyweight_A',
            bodySliders,
            pose: save.PoseID || 'pose_ready',
            face: {
                headShape: { jawWidth: getSlider('jawWidth', 50), chinSize: getSlider('chinSize', 50) },
                eyes: { shape: getSlider('eyeShape', 1), size: getSlider('eyeSize', 50), color: save.EyeColor ?? '#ff0000', spacing: getSlider('eyeSpacing', 50) },
                nose: { width: getSlider('noseWidth', 0), height: getSlider('noseHeight', 0) },
                mouth: { width: getSlider('mouthWidth', 0), lipThickness: getSlider('lipThickness', 0) },
                teeth: findItem('teeth_', { ItemID: DEFAULT_CAW2K26_TEETH }).ItemID,
                eyelashes: findItem('lash_', { ItemID: DEFAULT_CAW2K26_EYELASHES }).ItemID,
                makeupLayers: filterItems(['makeup_']),
                paintLayers: filterItems(['paint_']),
                scars: filterItems(['scar_']).map((i) => i.ItemID),
                blemishes: filterItems(['blemish_']).map((i) => i.ItemID)
            },
            hair: {
                style: findItem('hair_', { ItemID: DEFAULT_CAW2K26_HAIR, LayerOrder: 0, ColorOverride: { r: 0.1, g: 0.1, b: 0.1, a: 1 }, Opacity: 1 }) as FEquippedItem,
                facialHair: findItem('beard_', { ItemID: 'none', LayerOrder: 0, ColorOverride: { r: 0.1, g: 0.1, b: 0.1, a: 1 }, Opacity: 1 }) as FEquippedItem
            },
            torso: {
                base: findItem('skin_', { ItemID: 'skin_default', LayerOrder: 0, ColorOverride: { r: 1, g: 0.8, b: 0.7, a: 1 }, Opacity: 1 }) as FEquippedItem,
                accessories: filterItems(['torso_acc_'])
            },
            masks: filterItems(['mask_']),
            clothing: {
                headwear: filterItems(['headwear_', 'hat_']),
                // 'outfit_' (OUTFITS + COMBINATION) and 'socks_' (SOCKS)
                // were missing here — 2K26 outfits and socks saved fine
                // but were silently dropped on the next load (PS-8).
                upperBody: filterItems(['upper_', 'jacket_', 'shirt_', 'outfit_']),
                lowerBody: filterItems(['lower_', 'trunks_', 'pants_']),
                footwear: filterItems(['footwear_', 'boots_', 'shoes_', 'socks_'])
            },
            accessories: filterItems(['acc_']),
            traits: save.SubTraits || [],
            injuries: save.Injuries || { head: 0, torso: 0, leftArm: 0, rightArm: 0, leftLeg: 0, rightLeg: 0 },
            moveset,
            // Missing on old saves = undefined; old saves keep working.
            extraAttires: save.ExtraAttires,
            bio: save.Bio,
            personas: save.Personas,
            attireModels: save.AttireModels as SuperstarProfile['attireModels'],
            mixedParts: save.MixedParts as SuperstarProfile['mixedParts'],
            caw2k26: save.Caw2k26,
        };
    }
}

export function createDefaultProfile(): SuperstarProfile {
    return {
        id: 'bannon_superstar_1',
        name: 'John Bannon',
        bodyTemplate: 'heavyweight_A',
        bodySliders: {
            headSize: 50,
            neck: 50,
            shoulders: 50,
            arms: 50,
            chest: 50,
            waist: 50,
            hips: 50,
            legs: 50,
            height: 185,
            muscleWeight: 80,
        },
        pose: 'pose_ready',
        face: {
            headShape: { jawWidth: 50, chinSize: 50 },
            eyes: { shape: 1, size: 50, color: '#3b82f6', spacing: 50 },
            teeth: DEFAULT_CAW2K26_TEETH,
            eyelashes: DEFAULT_CAW2K26_EYELASHES,
            makeupLayers: [],
            paintLayers: [],
            scars: [],
            blemishes: []
        },
        hair: {
            style: { ItemID: DEFAULT_CAW2K26_HAIR, LayerOrder: 0, ColorOverride: { r: 0.1, g: 0.1, b: 0.1, a: 1 }, Opacity: 1 },
            facialHair: { ItemID: 'none', LayerOrder: 0, ColorOverride: { r: 0.1, g: 0.1, b: 0.1, a: 1 }, Opacity: 1 }
        },
        torso: {
            base: { ItemID: 'skin_default', LayerOrder: 0, ColorOverride: { r: 1, g: 0.8, b: 0.7, a: 1 }, Opacity: 1 },
            accessories: []
        },
        masks: [],
        clothing: {
            upperBody: [],
            lowerBody: [
                { ItemID: 'trunks_default', LayerOrder: 1, ColorOverride: { r: 0.1, g: 0.1, b: 0.1, a: 1 }, Opacity: 1 }
            ]
        },
        accessories: [],
        traits: [
            "aggression:0.50",
            "defense:0.50",
            "range:0.50",
            "grapple:0.50",
            "risk:0.50",
            "patience:0.50",
            "showmanship:0.50"
        ],
        injuries: {
            head: 0,
            torso: 0,
            leftArm: 0,
            rightArm: 0,
            leftLeg: 0,
            rightLeg: 0
        },
        moveset: createDefaultMoveset(),
    };
}
