// Neutral is my selection of a standing_other take, motion 153; not a decoded idle label. Other bands use owner locomotion hashes.
export const movement={idle:'8031024645F1119C',walk:'AB0BA9D782E66425',jog:'5650ECD59002AE53',run:'5650F2D59002B885'}
export const tracks=Object.fromEntries(Object.values(movement).map((hash,i)=>[hash,[hash,[0,1.58,2.85,4.86][i]]]))
export const thresholds={"walk_from": 0.25, "jog_from": 2.1, "run_from": 3.6}
export const dives=['AKI_DIVING_ELBOW_P1','AKI_FROG_SPLASH_P1']
export const gestures=['TAUNT_FLEX','TAUNT_POINT','TAUNT_CALLOUT','TAUNT_ARMS_WIDE','TAU_HEADCRACK','GEN_TAUNT_ARMS']
