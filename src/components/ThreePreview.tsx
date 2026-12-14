// ThreePreview.tsx — the creator's live 3D preview (PS-8b rewrite).
//
// BEFORE (PS-8 and earlier): a procedural stand-in — a cylinder torso +
// a sphere head in its own three.js scene, taking no props and reading no
// profile. Mars flagged it: the preview pane was an empty stub showing
// procedural three.js stuff instead of the high-level 2K26 work.
//
// NOW: loads the REAL character GLB (the active attire model's GLB, or
// Mars's Bannon model when no model is picked) and applies the picked
// parts through CUSTOMIZE v1.5.0 — donor hair via setHair, hair colour via
// setColor, beard via addBeard. No stub, no procedural stand-in anywhere:
// when the model can't load, or the 3D engine isn't on the page, the pane
// says so in plain words instead of drawing a fake body.
//
// THREE INSTANCE: this component uses the page's GLOBAL three (r128,
// window.THREE — the same instance the engine and the CUSTOMIZE brick
// run on), NOT an npm `three` import. A bundled npm three would be a
// second instance, and the brick's ops on the preview model (which clone
// meshes and rebind skeletons with the global THREE) would break. The
// harness loads assets/vendor/three.min.js + GLTFLoader.js before the
// React bundle, exactly as the engine page does.
import { useEffect, useRef, useState } from 'react';
import type { PreviewParts } from '../data/preview-parts';
import {
    customizeAddBeard,
    customizeSetColor,
    customizeSetHair,
    isCustomizeReady,
    loadCustomizeData,
    resetCustomization,
    type CustomizeFighter,
} from '../data/customize-wiring';

// The page's vendored three r128 (see the header note). Typed loosely on
// purpose: the app has no @types/three, and the proof is the rendered
// screenshot, not the type-checker (TSX is esbuild-transpiled, per the
// PS-8 precedent).
type ThreeGlobal = any;

declare global {
    interface Window {
        THREE?: ThreeGlobal;
    }
}

function three(): ThreeGlobal | undefined {
    return typeof window !== 'undefined' ? window.THREE : undefined;
}

type PreviewStatus = 'loading' | 'ready' | 'no-three' | 'failed';

export function ThreePreview({ parts }: { parts: PreviewParts }) {
    const mountRef = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState<PreviewStatus>('loading');
    const [applyNote, setApplyNote] = useState<string | null>(null);
    // Full / head zoom, like 2K26's creator preview. Head view pauses the
    // turntable and faces the model front so the hair + beard stay in frame.
    const [zoom, setZoom] = useState<'full' | 'head'>('full');
    const zoomRef = useRef(zoom);
    zoomRef.current = zoom;
    // The live three objects + the current fighter. Kept in a ref (never in
    // state — re-rendering on every frame would thrash React).
    const liveRef = useRef<{
        renderer: any;
        scene: any;
        camera: any;
        fighter: CustomizeFighter | null;
        frameId: number;
        loadGen: number;
        applyGen: number;
    } | null>(null);
    // Latest parts for the async apply (the model load outlives renders).
    const partsRef = useRef(parts);
    partsRef.current = parts;

    // ---- did setHair actually put the hair ON the head? ----
    // The brick reports ok:true whenever the copy + rebind succeeds — even
    // when the fit lands the hair at 2K26 head height on a model whose head
    // is somewhere else (the Tripo Bannon rig: hair 0.5m above the head).
    // Verify: the copied hair's centre must be near the head (top of the
    // body box, hair meshes excluded). Long hair pulls the centre down, so
    // the threshold is generous (0.4m); a 1m miss is a misplacement.
    const hairPlacementOk = (fighter: CustomizeFighter): boolean => {
        const T = three();
        const model = (fighter as { model?: any }).model;
        if (!T || !model) return true; // nothing to verify against
        model.updateMatrixWorld(true, true);
        const hairMeshes: any[] = [];
        const bodyBox = new T.Box3();
        let bodyFound = false;
        model.traverse((o: any) => {
            if (!o.isMesh) return;
            if (o.name === 'M_Hair' || o.name === 'M_Hair2') {
                hairMeshes.push(o);
                return;
            }
            bodyBox.expandByObject(o);
            bodyFound = true;
        });
        if (hairMeshes.length === 0 || !bodyFound) return true;
        const bodyCenter = bodyBox.getCenter(new T.Vector3());
        const bodySize = bodyBox.getSize(new T.Vector3());
        const headPoint = new T.Vector3(bodyCenter.x, bodyBox.max.y - bodySize.y * 0.15, bodyCenter.z);
        const hairBox = new T.Box3();
        for (const m of hairMeshes) hairBox.expandByObject(m);
        const hairCenter = hairBox.getCenter(new T.Vector3());
        return hairCenter.distanceTo(headPoint) <= 0.4;
    };

    // ---- apply the picked parts through the brick (hair, colour, beard) ----
    const applyParts = async (fighter: CustomizeFighter, gen: number) => {
        const live = liveRef.current;
        if (!live || gen !== live.applyGen) return;
        const p = partsRef.current;
        if (!isCustomizeReady()) {
            setApplyNote('Part swaps unavailable — the customizer is not loaded.');
            return;
        }
        try {
            await loadCustomizeData();
        } catch {
            // loadData never rejects for missing files; this is belt-and-braces.
        }
        if (gen !== live.applyGen) return;
        // Start from the model's own look, then apply the picks in order.
        resetCustomization(fighter);
        const failures: string[] = [];
        if (p.hair.kind === 'donor' && p.hair.donorGlb) {
            const r = await customizeSetHair(fighter, p.hair.donorGlb);
            if (!r.ok) {
                failures.push(`the donor hair (${p.hair.label}) didn't fit this model — showing the model's own hair.`);
            } else if (!hairPlacementOk(fighter)) {
                // setHair reports ok even when it places the hair at 2K26
                // head height on a non-2K26 rig (proven on the Bannon
                // model: M_Hair landed 0.5m above the head, invisible in
                // frame, no failure reported). Verify the placement and
                // remove the misplaced hair instead of trusting ok:true.
                resetCustomization(fighter);
                failures.push(`the donor hair (${p.hair.label}) didn't fit this model — showing the model's own hair.`);
            }
        }
        if (gen !== live.applyGen) return;
        // Hair colour applies to whatever hair is showing (donor or base).
        customizeSetColor(fighter, 'HAIR', p.hairColor);
        if (p.beard.style) {
            const r = await customizeAddBeard(fighter, p.beard.style, {
                color: p.beardColor,
                opacity: p.beard.opacity ?? 1,
            });
            if (!r.ok) failures.push(`the beard (${p.beard.label}) couldn't be applied to this model.`);
        }
        if (gen !== live.applyGen) return;
        // Only touch state while this preview instance is still live
        // (StrictMode double-mounts in the harness: the first instance's
        // async apply must not write into the second one).
        if (liveRef.current !== live) return;
        setApplyNote(failures.length > 0 ? failures.join(' ') : null);
    };

    // ---- frame the camera: full body (PS-3's full camera) or head close-up ----
    const frameCamera = (view: 'full' | 'head') => {
        const live = liveRef.current;
        const T = three();
        const fighter = live?.fighter as { model?: any } | null;
        if (!live || !T || !fighter?.model) return;
        const model = fighter.model;
        if (view === 'head') {
            // Head centre from the M_Head mesh; if the model has no M_Head
            // (e.g. a Tripo model), fall back to the top of the body box.
            let headCenter: any = null;
            model.traverse((o: any) => {
                if (!headCenter && o.isMesh && o.name === 'M_Head') {
                    headCenter = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
                }
            });
            if (!headCenter) {
                const box = new T.Box3().setFromObject(model);
                const c = box.getCenter(new T.Vector3());
                const s = box.getSize(new T.Vector3());
                headCenter = new T.Vector3(c.x, box.max.y - s.y * 0.12, c.z);
            }
            model.rotation.y = 0; // face front, hold still for the close-up
            live.camera.position.set(headCenter.x, headCenter.y + 0.02, headCenter.z + 1.0);
            live.camera.lookAt(headCenter.x, headCenter.y, headCenter.z);
            return;
        }
        const box = new T.Box3().setFromObject(model);
        const center = box.getCenter(new T.Vector3());
        const size = box.getSize(new T.Vector3());
        live.camera.position.set(center.x, center.y + 0.05, center.z + Math.max(size.y * 1.75, 3.2));
        live.camera.lookAt(center.x, center.y, center.z);
    };

    // ---- mount once: renderer, scene, lights, turntable loop ----
    useEffect(() => {
        const mount = mountRef.current;
        const T = three();
        if (!mount || !T || !T.GLTFLoader) {
            setStatus('no-three');
            return;
        }
        const scene = new T.Scene();
        scene.background = null; // transparent — the pane's backdrop shows through
        const camera = new T.PerspectiveCamera(40, 1, 0.05, 100);
        const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(1);
        if (renderer.outputEncoding !== undefined && T.sRGBEncoding !== undefined) {
            renderer.outputEncoding = T.sRGBEncoding;
        }
        mount.appendChild(renderer.domElement);
        // PS-3 proof lighting: hemisphere + key + fill.
        scene.add(new T.HemisphereLight(0xffffff, 0x444455, 0.95));
        const key = new T.DirectionalLight(0xffffff, 0.95);
        key.position.set(2, 4, 4);
        scene.add(key);
        const fill = new T.DirectionalLight(0x99aaff, 0.35);
        fill.position.set(-3, 2, -2);
        scene.add(fill);

        const live = { renderer, scene, camera, fighter: null as CustomizeFighter | null, frameId: 0, loadGen: 0, applyGen: 0 };
        liveRef.current = live;

        const resize = () => {
            if (!mountRef.current) return;
            const w = mountRef.current.clientWidth || 1;
            const h = mountRef.current.clientHeight || 1;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        };
        resize();
        window.addEventListener('resize', resize);

        let frameId = 0;
        let lastRenderEnd = 0;
        let lastRenderMs = 16;
        let lastRotate = 0;
        const animate = (now: number = 0) => {
            frameId = requestAnimationFrame(animate);
            // Adaptive pacing: a creator turntable doesn't need 60fps, and
            // a fixed 20fps cap still saturates the main thread when one
            // frame takes longer than the interval (SwiftShader on a loaded
            // VM: a trivial evaluate took 23s). So the next frame waits for
            // max(50ms, last render time) AFTER the last render finished —
            // rendering never takes more than ~half the main thread, and
            // the UI stays responsive. Rotation scales with elapsed time so
            // the turntable speed is the same at any frame rate.
            if (now - lastRenderEnd < Math.max(50, lastRenderMs)) return;
            const f = live.fighter;
            // Turntable only in full view; the head close-up holds still.
            if (f && (f as { model?: any }).model && zoomRef.current === 'full') {
                const dt = lastRotate === 0 ? 50 : now - lastRotate;
                (f as { model: any }).model.rotation.y += 0.005 * (dt / 50);
            }
            lastRotate = now;
            const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
            renderer.render(scene, camera);
            lastRenderMs = typeof performance !== 'undefined' ? performance.now() - t0 : 16;
            lastRenderEnd = typeof performance !== 'undefined' ? performance.now() : now;
        };
        animate();
        live.frameId = frameId;

        return () => {
            cancelAnimationFrame(frameId);
            window.removeEventListener('resize', resize);
            liveRef.current = null;
            try {
                if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
            } catch { /* already gone */ }
            renderer.dispose();
        };
    }, []);

    // ---- model load (on modelUrl change): swap the GLB, frame it, apply parts ----
    useEffect(() => {
        const live = liveRef.current;
        const T = three();
        if (!live || !T || !T.GLTFLoader) return;
        const gen = ++live.loadGen;
        setStatus('loading');
        setApplyNote(null);
        const loader = new T.GLTFLoader();
        // Mars's Bannon model is meshopt-compressed (EXT_meshopt_compression,
        // required) — the loader needs the page's MeshoptDecoder, the same
        // one the engine page loads. Without it the default model fails to
        // load and the preview shows the failure caption.
        const meshopt = (window as any).MeshoptDecoder;
        if (meshopt && typeof loader.setMeshoptDecoder === 'function') {
            loader.setMeshoptDecoder(meshopt);
        }
        loader.load(
            parts.modelUrl,
            (gltf: any) => {
                if (gen !== live.loadGen) return; // a newer load superseded this one
                if (live.fighter && (live.fighter as { model?: any }).model) {
                    live.scene.remove((live.fighter as { model: any }).model);
                }
                const fighter: CustomizeFighter = { model: gltf.scene, modelUrl: parts.modelUrl, name: 'Preview' };
                live.fighter = fighter;
                live.scene.add(gltf.scene);
                frameCamera(zoomRef.current);
                setStatus('ready');
                live.applyGen++;
                void applyParts(fighter, live.applyGen);
            },
            undefined,
            () => {
                if (gen !== live.loadGen) return;
                setStatus('failed');
            },
        );
        // Invalidate the in-flight load on cleanup (StrictMode double-mount
        // in the harness starts two loads; only the second one may land).
        return () => {
            live.loadGen++;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parts.modelUrl]);

    // ---- re-apply when the picks change (same model) ----
    useEffect(() => {
        const live = liveRef.current;
        if (!live || !live.fighter || status !== 'ready') return;
        live.applyGen++;
        void applyParts(live.fighter, live.applyGen);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parts.hair.itemId, parts.hair.donorGlb, parts.hairColor, parts.beard.itemId, parts.beardColor, parts.beard.opacity]);

    // ---- re-frame when the zoom changes ----
    useEffect(() => {
        if (status === 'ready') frameCamera(zoom);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [zoom]);

    const statusText =
        status === 'loading'
            ? 'Loading model…'
            : status === 'no-three'
              ? '3D engine not loaded — preview unavailable.'
              : status === 'failed'
                ? `Model failed to load (${parts.modelUrl}).`
                : null;
    const caption = [statusText, applyNote, parts.note].filter(Boolean).join(' ');

    return (
        <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 5 }}>
            <div ref={mountRef} className="absolute inset-0" />
            {caption && (
                <div className="absolute top-3 left-3 z-10 max-w-[calc(100%-180px)] px-2 py-1 bg-neutral-950/80 rounded text-[10px] leading-relaxed text-neutral-300 border border-neutral-800">
                    {caption}
                </div>
            )}
            {status === 'ready' && (
                // Bottom-centre on desktop (bottom-left on a phone), raised
                // above the DB logger chip: the chip is 320px wide at
                // bottom-right, and on a 736px preview it overlaps a
                // bottom-centre pair by ~12px. bottom-14 clears its ~36px
                // height at every width; the save toast (bottom-left) only
                // covers the buttons for a few seconds after a save.
                <div className="absolute bottom-14 left-3 md:left-1/2 md:-translate-x-1/2 z-10 flex gap-1 pointer-events-auto">
                    {(['full', 'head'] as const).map((v) => (
                        <button
                            key={v}
                            onClick={() => setZoom(v)}
                            className={`px-2 py-1 rounded text-[10px] font-bold tracking-wider border ${zoom === v ? 'bg-red-600 border-red-600 text-white' : 'bg-neutral-950/80 border-neutral-700 text-neutral-300'}`}
                        >
                            {v === 'full' ? 'FULL' : 'HEAD'}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
