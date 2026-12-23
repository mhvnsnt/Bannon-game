import json,sys
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'assets/data/2k26_physics_constants.json'))
checks=[d['rope']['material']['restitution']==0.3984,d['ring']['mat']['mass_kg']==50,350 in d['damage']['hp_presets_2k26'],d['weapon_break']['props_break_settings']['records']==749,d['damage']['attackdata']['oracle_target']['offset']==2888250206,'not_in_any_held' in d['rope']['stiffness_damping_tension_breakforce']['status']]
print('PASS' if all(checks) else 'FAIL',sum(checks),'/',len(checks)); sys.exit(0 if all(checks) else 1)
