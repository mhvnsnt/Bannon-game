// wmxix-skeleton-70.ts — WWE WrestleMania XIX 70-bone wrestler skeleton, world frame, meters.
// Source: western-heart teardown/wwe-wrestlemania-xix/docs/wrestler-skeleton-000.json
// (measured from model/wrestler/000_0.ymg, 64-byte slots at file 0xF3BC).
// Conventions: file coords are Y-Z-X order; world = [file_y, file_x, file_z] (perm (1,0,2))
// per WMXIX-ASSEMBLY-SOLUTION.md. Units /100 -> meters. Local rotation = file euler
// (R = Rx @ Ry @ Rz) conjugated by the axis permutation into world frame, as a quaternion.
// Chaining localPos + localRot reproduces restWorldPos (verified, max diff 3.2e-6).
// Rest pose: standing, arms out to the sides, pelvis at y=0, head bone y=0.695, toes y=-1.028.
// NOTE: this is the MESH skeleton. The ANIMATION rig is the .ycg 42-record 1-DOF hinge
// system — YANM clips drive ycg groups, not these bones directly (see animations/FORMAT.md).

export interface WmxixBone {
  index: number;
  name: string;
  parent: number; // -1 = root
  children: number[];
  /** Local translation in world frame, meters. */
  localPos: [number, number, number];
  /** Local rotation in world frame, quaternion [w, x, y, z]. */
  localRot: [number, number, number, number];
  /** Bone length, meters. */
  length: number;
  /** FK rest-pose world position, meters (Bip root at [-1.027, 0, 0] — Yukes convention). */
  restWorldPos: [number, number, number];
  /** Rest-pose world position with the Bip root recentered to the origin. */
  restWorldPosRoot0: [number, number, number];
}

export const WMXIX_SKELETON_70: WmxixBone[] = [
  { index: 0, name: "Bip", parent: -1, children: [1], localPos: [-1.02695, 0.0, 0.0], localRot: [0.707107, -0.707107, 0.0, 0.0], length: 0.0, restWorldPos: [-1.02695, 0.0, 0.0], restWorldPosRoot0: [0.0, 0.0, 0.0] },
  { index: 1, name: "Bip Pelvis", parent: 0, children: [2, 60, 65], localPos: [0.0, 0.0, 0.0], localRot: [0.5, 0.5, 0.5, 0.5], length: 0.143633, restWorldPos: [-1.02695, 0.0, 0.0], restWorldPosRoot0: [0.0, 0.0, 0.0] },
  { index: 2, name: "Bip Spine", parent: 1, children: [3], localPos: [-0.0, 0.143633, 0.0], localRot: [1.0, 0.0, 0.0, -4e-06], length: 0.206473, restWorldPos: [-1.02695, 0.143633, -0.0], restWorldPosRoot0: [0.0, 0.143633, -0.0] },
  { index: 3, name: "Bip Spine1", parent: 2, children: [4, 18, 39], localPos: [0.0, 0.206473, 0.0], localRot: [1.0, -0.0, -0.0, -0.0], length: 0.20913, restWorldPos: [-1.02695, 0.350106, -2e-06], restWorldPosRoot0: [0.0, 0.350106, -2e-06] },
  { index: 4, name: "Bip Neck", parent: 3, children: [5], localPos: [0.0, 0.20913, -0.0], localRot: [1.0, 0.0, -0.0, 0.000289], length: 0.135764, restWorldPos: [-1.02695, 0.559236, -4e-06], restWorldPosRoot0: [0.0, 0.559236, -4e-06] },
  { index: 5, name: "Bip Head", parent: 4, children: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], localPos: [0.0, 0.135764, 0.0], localRot: [1.0, -0.0, -0.0, -0.000284], length: 0.262262, restWorldPos: [-1.02695, 0.695, 7.4e-05], restWorldPosRoot0: [0.0, 0.695, 7.4e-05] },
  { index: 6, name: "right_lip", parent: 5, children: [], localPos: [0.01, 0.031931, 0.047307], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.101012, restWorldPos: [-0.979643, 0.726931, -0.009926], restWorldPosRoot0: [0.047307, 0.726931, -0.009926] },
  { index: 7, name: "top_tooth", parent: 5, children: [], localPos: [-0.0, 0.035165, 0.04932], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.073009, restWorldPos: [-0.97763, 0.730165, 7.4e-05], restWorldPosRoot0: [0.04932, 0.730165, 7.4e-05] },
  { index: 8, name: "low_tooth", parent: 5, children: [], localPos: [-0.0, 0.028715, 0.049295], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.073009, restWorldPos: [-0.977655, 0.723715, 7.4e-05], restWorldPosRoot0: [0.049295, 0.723715, 7.4e-05] },
  { index: 9, name: "low_lip", parent: 5, children: [], localPos: [-0.0, 0.028706, 0.047295], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.101012, restWorldPos: [-0.979655, 0.723706, 7.4e-05], restWorldPosRoot0: [0.047295, 0.723706, 7.4e-05] },
  { index: 10, name: "top_lip", parent: 5, children: [], localPos: [-0.0, 0.035156, 0.047319], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.101012, restWorldPos: [-0.979631, 0.730156, 7.4e-05], restWorldPosRoot0: [0.047319, 0.730156, 7.4e-05] },
  { index: 11, name: "left_lip", parent: 5, children: [], localPos: [-0.01, 0.031931, 0.047307], localRot: [0.5, 0.5, -0.5, 0.5], length: 0.101012, restWorldPos: [-0.979643, 0.726931, 0.010074], restWorldPosRoot0: [0.047307, 0.726931, 0.010074] },
  { index: 12, name: "r_top_eye", parent: 5, children: [], localPos: [0.040024, 0.107777, 0.094767], localRot: [0.560986, 0.43046, -0.560985, 0.430459], length: 0.025547, restWorldPos: [-0.932183, 0.802778, -0.03995], restWorldPosRoot0: [0.094767, 0.802778, -0.03995] },
  { index: 13, name: "l_low_eye", parent: 5, children: [], localPos: [-0.039976, 0.106603, 0.094762], localRot: [0.477713, 0.521332, -0.477716, 0.521336], length: 0.025037, restWorldPos: [-0.932188, 0.801603, 0.04005], restWorldPosRoot0: [0.094762, 0.801603, 0.04005] },
  { index: 14, name: "l_top_eye", parent: 5, children: [], localPos: [-0.039976, 0.107777, 0.094767], localRot: [0.560987, 0.430461, -0.560984, 0.430458], length: 0.025548, restWorldPos: [-0.932183, 0.802777, 0.04005], restWorldPosRoot0: [0.094767, 0.802777, 0.04005] },
  { index: 15, name: "r_low_eye", parent: 5, children: [], localPos: [0.040024, 0.106603, 0.094762], localRot: [0.477714, 0.521333, -0.477715, 0.521335], length: 0.025037, restWorldPos: [-0.932188, 0.801604, -0.03995], restWorldPosRoot0: [0.094762, 0.801604, -0.03995] },
  { index: 16, name: "l_mayu", parent: 5, children: [], localPos: [-0.024927, 0.129438, 0.130551], localRot: [-0.153046, 0.690346, 0.690345, 0.153046], length: 0.055001, restWorldPos: [-0.896399, 0.824438, 0.025001], restWorldPosRoot0: [0.130551, 0.824438, 0.025001] },
  { index: 17, name: "r_mayu", parent: 5, children: [], localPos: [0.025073, 0.129438, 0.130554], localRot: [0.690345, -0.153046, -0.153046, -0.690346], length: 0.055001, restWorldPos: [-0.896396, 0.824439, -0.024999], restWorldPosRoot0: [0.130554, 0.824439, -0.024999] },
  { index: 18, name: "Bip R Clavicle", parent: 3, children: [19], localPos: [0.03044, 0.208444, -0.0], localRot: [0.0, -0.706903, 0.707311, -0.0], length: 0.208586, restWorldPos: [-1.02695, 0.55855, -0.030444], restWorldPosRoot0: [0.0, 0.55855, -0.030444] },
  { index: 19, name: "Bip R UpperArm", parent: 18, children: [20, 21], localPos: [8.4e-05, 0.208586, -0.0], localRot: [0.999997, 6e-06, 0.001895, 0.001754], length: 0.298644, restWorldPos: [-1.02695, 0.558588, 0.178143], restWorldPosRoot0: [0.0, 0.558588, 0.178143] },
  { index: 20, name: "Bip R UpperArm_s", parent: 19, children: [], localPos: [-7.9e-05, 0.0, 0.0], localRot: [1.0, -0.0, 0.0, 0.0], length: 0.149322, restWorldPos: [-1.02695, 0.558667, 0.178142], restWorldPosRoot0: [0.0, 0.558667, 0.178142] },
  { index: 21, name: "Bip R Forearm", parent: 19, children: [22], localPos: [0.001528, 0.298644, -0.0], localRot: [1.0, 0.0, 0.0, 2e-06], length: 0.262848, restWorldPos: [-1.02695, 0.558282, 0.476791], restWorldPosRoot0: [0.0, 0.558282, 0.476791] },
  { index: 22, name: "Bip R Hand", parent: 21, children: [23, 24, 27, 30, 33, 36], localPos: [0.001637, 0.262848, -6.2e-05], localRot: [0.707384, 3.7e-05, -0.706829, 2.4e-05], length: 0.112639, restWorldPos: [-1.026886, 0.557723, 0.739644], restWorldPosRoot0: [6.4e-05, 0.557723, 0.739644] },
  { index: 23, name: "Bip R Hand_s", parent: 22, children: [], localPos: [6.2e-05, 1e-06, 0.000222], localRot: [1.0, -5e-06, -0.0, -3e-06], length: 0.05632, restWorldPos: [-1.026949, 0.557944, 0.739644], restWorldPosRoot0: [1e-06, 0.557944, 0.739644] },
  { index: 24, name: "Bip R Finger4", parent: 22, children: [25], localPos: [0.051123, 0.10062, -0.014281], localRot: [0.996917, -0.000888, -0.002566, -0.078422], length: 0.02685, restWorldPos: [-1.077947, 0.543629, 0.840322], restWorldPosRoot0: [-0.050997, 0.543629, 0.840322] },
  { index: 25, name: "Bip R Finger41", parent: 24, children: [26], localPos: [8.3e-05, 0.02685, -0.001326], localRot: [1.0, -0.0, 0.0, -0.0], length: 0.019485, restWorldPos: [-1.082229, 0.542358, 0.866831], restWorldPosRoot0: [-0.055279, 0.542358, 0.866831] },
  { index: 26, name: "Bip R Finger42", parent: 25, children: [], localPos: [6e-05, 0.019485, -0.001018], localRot: [1.0, 0.0, -0.0, 0.0], length: 0.043835, restWorldPos: [-1.085336, 0.54138, 0.886069], restWorldPosRoot0: [-0.058386, 0.54138, 0.886069] },
  { index: 27, name: "Bip R Finger3", parent: 22, children: [28], localPos: [0.027739, 0.110215, -0.01439], localRot: [0.999531, -0.001247, -0.002412, -0.030503], length: 0.029626, restWorldPos: [-1.054563, 0.543667, 0.849917], restWorldPosRoot0: [-0.027613, 0.543667, 0.849917] },
  { index: 28, name: "Bip R Finger31", parent: 27, children: [29], localPos: [9.7e-05, 0.029626, -0.000693], localRot: [1.0, 0.0, -0.0, 0.0], length: 0.024512, restWorldPos: [-1.056468, 0.54302, 0.879483], restWorldPosRoot0: [-0.029518, 0.54302, 0.879483] },
  { index: 29, name: "Bip R Finger32", parent: 28, children: [], localPos: [8e-05, 0.024512, -0.00059], localRot: [1.0, 0.0, 0.0, -0.0], length: 0.04961, restWorldPos: [-1.058043, 0.542468, 0.903946], restWorldPosRoot0: [-0.031093, 0.542468, 0.903946] },
  { index: 30, name: "Bip R Finger2", parent: 22, children: [31], localPos: [-0.000114, 0.112639, -0.014418], localRot: [0.999996, -0.001462, -0.002287, 3.5e-05], length: 0.034586, restWorldPos: [-1.026711, 0.543777, 0.852342], restWorldPosRoot0: [0.000239, 0.543777, 0.852342] },
  { index: 31, name: "Bip R Finger21", parent: 30, children: [32], localPos: [0.000107, 0.034586, -3.7e-05], localRot: [1.0, 0.0, 0.0, 0.0], length: 0.028258, restWorldPos: [-1.026816, 0.543783, 0.886928], restWorldPosRoot0: [0.000134, 0.543783, 0.886928] },
  { index: 32, name: "Bip R Finger22", parent: 31, children: [], localPos: [8.7e-05, 0.028258, -3e-05], localRot: [1.0, -0.0, -0.0, 0.0], length: 0.053874, restWorldPos: [-1.026902, 0.543789, 0.915186], restWorldPosRoot0: [4.8e-05, 0.543789, 0.915186] },
  { index: 33, name: "Bip R Finger1", parent: 22, children: [34], localPos: [-0.028981, 0.111373, -0.014407], localRot: [0.999758, -0.001609, -0.002187, 0.02185], length: 0.029658, restWorldPos: [-0.997844, 0.543914, 0.851077], restWorldPosRoot0: [0.029106, 0.543914, 0.851077] },
  { index: 34, name: "Bip R Finger11", parent: 33, children: [35], localPos: [9.9e-05, 0.029658, 0.000489], localRot: [1.0, -0.0, 0.0, 0.0], length: 0.026596, restWorldPos: [-0.996648, 0.544435, 0.88071], restWorldPosRoot0: [0.030302, 0.544435, 0.88071] },
  { index: 35, name: "Bip R Finger12", parent: 34, children: [], localPos: [8.5e-05, 0.026596, 0.000446], localRot: [1.0, -0.0, -0.0, 0.0], length: 0.051624, restWorldPos: [-0.995572, 0.544909, 0.907284], restWorldPosRoot0: [0.031378, 0.544909, 0.907284] },
  { index: 36, name: "Bip R Finger0", parent: 22, children: [37], localPos: [-0.044968, 0.017079, 0.01053], localRot: [0.806542, 0.34301, 0.471488, 0.097631], length: 0.047925, restWorldPos: [-0.981968, 0.56853, 0.756679], restWorldPosRoot0: [0.044982, 0.56853, 0.756679] },
  { index: 37, name: "Bip R Finger01", parent: 36, children: [38], localPos: [0.000148, 0.047925, -5.1e-05], localRot: [1.0, 0.0, 0.0, -0.0], length: 0.031055, restWorldPos: [-0.990101, 0.599453, 0.792379], restWorldPosRoot0: [0.036849, 0.599453, 0.792379] },
  { index: 38, name: "Bip R Finger02", parent: 37, children: [], localPos: [9.6e-05, 0.031055, -3.3e-05], localRot: [1.0, -0.0, -0.0, 0.0], length: 0.046944, restWorldPos: [-0.995371, 0.61949, 0.815512], restWorldPosRoot0: [0.031579, 0.61949, 0.815512] },
  { index: 39, name: "Bip L Clavicle", parent: 3, children: [40], localPos: [-0.03044, 0.208409, 0.0], localRot: [0.0, 0.707311, 0.706902, -0.0], length: 0.208594, restWorldPos: [-1.02695, 0.558516, 0.030436], restWorldPosRoot0: [0.0, 0.558516, 0.030436] },
  { index: 40, name: "Bip L UpperArm", parent: 39, children: [41, 42], localPos: [7.4e-05, 0.208594, 0.0], localRot: [1.0, 0.0, 0.0, -2e-06], length: 0.298646, restWorldPos: [-1.02695, 0.558467, -0.178158], restWorldPosRoot0: [0.0, 0.558467, -0.178158] },
  { index: 41, name: "Bip L UpperArm_s", parent: 40, children: [], localPos: [-7.4e-05, -0.0, 0.0], localRot: [1.0, 0.0, -0.0, -3e-06], length: 0.149323, restWorldPos: [-1.02695, 0.558393, -0.178158], restWorldPosRoot0: [0.0, 0.558393, -0.178158] },
  { index: 42, name: "Bip L Forearm", parent: 40, children: [43], localPos: [-7.5e-05, 0.298646, 0.0], localRot: [1.0, -0.0, 1e-06, 1e-06], length: 0.262854, restWorldPos: [-1.02695, 0.558218, -0.476804], restWorldPosRoot0: [0.0, 0.558218, -0.476804] },
  { index: 43, name: "Bip L Hand", parent: 42, children: [44, 45, 48, 51, 54, 57], localPos: [-1.6e-05, 0.262854, -3e-06], localRot: [0.707391, 0.000345, 0.706822, 0.000402], length: 0.112688, restWorldPos: [-1.026947, 0.558049, -0.739657], restWorldPosRoot0: [3e-06, 0.558049, -0.739657] },
  { index: 44, name: "Bip L Hand_s", parent: 43, children: [], localPos: [-3e-06, -0.0, 1.6e-05], localRot: [1.0, 0.000529, -0.0, 4e-05], length: 0.056344, restWorldPos: [-1.02695, 0.558065, -0.739657], restWorldPosRoot0: [0.0, 0.558065, -0.739657] },
  { index: 45, name: "Bip L Finger4", parent: 43, children: [46], localPos: [-0.051019, 0.100664, -0.016303], localRot: [0.996914, 0.000331, 0.000333, 0.078499], length: 0.02685, restWorldPos: [-1.078059, 0.541638, -0.840257], restWorldPosRoot0: [-0.051109, 0.541638, -0.840257] },
  { index: 46, name: "Bip L Finger41", parent: 45, children: [47], localPos: [8.3e-05, 0.02685, -0.001327], localRot: [1.0, -0.0, 0.0, -0.0], length: 0.019484, restWorldPos: [-1.082207, 0.540309, -0.866784], restWorldPosRoot0: [-0.055257, 0.540309, -0.866784] },
  { index: 47, name: "Bip L Finger42", parent: 46, children: [], localPos: [6e-05, 0.019484, -0.001018], localRot: [1.0, 0.0, -0.0, 0.0], length: 0.043835, restWorldPos: [-1.085218, 0.53929, -0.886034], restWorldPosRoot0: [-0.058268, 0.53929, -0.886034] },
  { index: 48, name: "Bip L Finger3", parent: 43, children: [49], localPos: [-0.027636, 0.110256, -0.016291], localRot: [0.999532, 0.000279, 0.000377, 0.030579], length: 0.029626, restWorldPos: [-1.054686, 0.541662, -0.849873], restWorldPosRoot0: [-0.027736, 0.541662, -0.849873] },
  { index: 49, name: "Bip L Finger31", parent: 48, children: [50], localPos: [9.7e-05, 0.029626, -0.000693], localRot: [1.0, 0.0, -0.0, 0.0], length: 0.024512, restWorldPos: [-1.056432, 0.540965, -0.879448], restWorldPosRoot0: [-0.029482, 0.540965, -0.879448] },
  { index: 50, name: "Bip L Finger32", parent: 49, children: [], localPos: [8e-05, 0.024512, -0.00059], localRot: [1.0, 0.0, 0.0, -0.0], length: 0.04961, restWorldPos: [-1.057876, 0.540372, -0.903917], restWorldPosRoot0: [-0.030926, 0.540372, -0.903917] },
  { index: 51, name: "Bip L Finger2", parent: 43, children: [52], localPos: [0.000216, 0.112688, -0.016207], localRot: [1.0, 0.000244, 0.000401, 4e-05], length: 0.034586, restWorldPos: [-1.026837, 0.541767, -0.852335], restWorldPosRoot0: [0.000113, 0.541767, -0.852335] },
  { index: 52, name: "Bip L Finger21", parent: 51, children: [53], localPos: [0.000107, 0.034586, -3.7e-05], localRot: [1.0, 0.0, 0.0, 0.0], length: 0.028258, restWorldPos: [-1.026769, 0.541724, -0.886921], restWorldPosRoot0: [0.000181, 0.541724, -0.886921] },
  { index: 53, name: "Bip L Finger22", parent: 52, children: [], localPos: [8.7e-05, 0.028258, -3e-05], localRot: [1.0, -0.0, -1e-06, 0.0], length: 0.053874, restWorldPos: [-1.026714, 0.541689, -0.915179], restWorldPosRoot0: [0.000236, 0.541689, -0.915179] },
  { index: 54, name: "Bip L Finger1", parent: 43, children: [55], localPos: [0.029083, 0.11143, -0.016091], localRot: [0.999763, 0.000217, 0.000416, -0.021775], length: 0.029658, restWorldPos: [-0.997969, 0.541907, -0.851107], restWorldPosRoot0: [0.028981, 0.541907, -0.851107] },
  { index: 55, name: "Bip L Finger11", parent: 54, children: [56], localPos: [9.9e-05, 0.029658, 0.000489], localRot: [1.0, -0.0, 0.0, 0.0], length: 0.026595, restWorldPos: [-0.99661, 0.54239, -0.880734], restWorldPosRoot0: [0.03034, 0.54239, -0.880734] },
  { index: 56, name: "Bip L Finger12", parent: 55, children: [], localPos: [8.5e-05, 0.026595, 0.000446], localRot: [1.0, -0.0, -0.0, 0.0], length: 0.051624, restWorldPos: [-0.995395, 0.54283, -0.907302], restWorldPosRoot0: [0.031555, 0.54283, -0.907302] },
  { index: 57, name: "Bip L Finger0", parent: 43, children: [58], localPos: [0.044992, 0.017049, 0.008585], localRot: [0.806149, 0.344674, -0.471364, -0.0956], length: 0.047925, restWorldPos: [-0.98198, 0.566659, -0.75676], restWorldPosRoot0: [0.04497, 0.566659, -0.75676] },
  { index: 58, name: "Bip L Finger01", parent: 57, children: [59], localPos: [0.000148, 0.047925, -5.1e-05], localRot: [1.0, 0.0, 0.0, -0.0], length: 0.031055, restWorldPos: [-0.990106, 0.597667, -0.792387], restWorldPosRoot0: [0.036844, 0.597667, -0.792387] },
  { index: 59, name: "Bip L Finger02", parent: 58, children: [], localPos: [9.6e-05, 0.031055, -3.3e-05], localRot: [1.0, -0.0, -0.0, 0.0], length: 0.046944, restWorldPos: [-0.995372, 0.61776, -0.815473], restWorldPosRoot0: [0.031578, 0.61776, -0.815473] },
  { index: 60, name: "Bip R Thigh", parent: 1, children: [61, 62], localPos: [0.104002, -0.00143, -0.0], localRot: [-0.0, 0.0, 0.0, 1.0], length: 0.448077, restWorldPos: [-1.02695, -0.00143, -0.104002], restWorldPosRoot0: [0.0, -0.00143, -0.104002] },
  { index: 61, name: "Bip R Thigh_s", parent: 60, children: [], localPos: [2e-06, 0.0, 0.0], localRot: [1.0, 0.0, -0.0, 0.0], length: 0.224038, restWorldPos: [-1.02695, -0.00143, -0.104], restWorldPosRoot0: [0.0, -0.00143, -0.104] },
  { index: 62, name: "Bip R Calf", parent: 60, children: [63], localPos: [-0.0, 0.448077, -0.0], localRot: [1.0, -0.0, 0.0, -0.0], length: 0.449913, restWorldPos: [-1.02695, -0.449507, -0.104002], restWorldPosRoot0: [0.0, -0.449507, -0.104002] },
  { index: 63, name: "Bip R Foot", parent: 62, children: [64], localPos: [-0.0, 0.449913, 0.0], localRot: [1.0, -0.0, 0.0, 0.0], length: 0.128205, restWorldPos: [-1.02695, -0.899421, -0.104002], restWorldPosRoot0: [0.0, -0.899421, -0.104002] },
  { index: 64, name: "Bip R Toe0", parent: 63, children: [], localPos: [0.0, 0.128205, 0.133374], localRot: [0.707107, 0.707107, 0.0, -0.0], length: 0.084249, restWorldPos: [-0.893576, -1.027626, -0.104001], restWorldPosRoot0: [0.133374, -1.027626, -0.104001] },
  { index: 65, name: "Bip L Thigh", parent: 1, children: [66, 67], localPos: [-0.104006, -0.00143, -0.0], localRot: [-2e-06, 1e-06, -1e-06, 1.0], length: 0.44808, restWorldPos: [-1.02695, -0.00143, 0.104006], restWorldPosRoot0: [0.0, -0.00143, 0.104006] },
  { index: 66, name: "Bip L Thigh_s", parent: 65, children: [], localPos: [-5e-06, -1e-06, -0.0], localRot: [1.0, -1e-06, -1e-06, -2e-06], length: 0.22404, restWorldPos: [-1.02695, -0.001429, 0.104001], restWorldPosRoot0: [0.0, -0.001429, 0.104001] },
  { index: 67, name: "Bip L Calf", parent: 65, children: [68], localPos: [-1e-06, 0.44808, -0.0], localRot: [1.0, 0.0, 4e-06, -4e-06], length: 0.449913, restWorldPos: [-1.026951, -0.44951, 0.104004], restWorldPosRoot0: [-1e-06, -0.44951, 0.104004] },
  { index: 68, name: "Bip L Foot", parent: 67, children: [69], localPos: [0.0, 0.449913, 0.0], localRot: [1.0, -3e-06, 1e-06, 1e-06], length: 0.128205, restWorldPos: [-1.026952, -0.899423, 0.104006], restWorldPosRoot0: [-2e-06, -0.899423, 0.104006] },
  { index: 69, name: "Bip L Toe0", parent: 68, children: [], localPos: [-0.0, 0.128205, 0.133374], localRot: [0.707107, 0.707107, 0.0, -0.0], length: 0.084249, restWorldPos: [-0.893579, -1.02763, 0.104007], restWorldPosRoot0: [0.133371, -1.02763, 0.104007] },
];

export const WMXIX_SKELETON_BONE_COUNT = 70;
export const WMXIX_SKELETON_SOURCE = 'western-heart teardown/wwe-wrestlemania-xix/docs/wrestler-skeleton-000.json';
