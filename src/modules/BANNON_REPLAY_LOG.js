/* Replay log: every move/reversal/variation fired is logged for replay review. — Muse Cape */
(function(g){'use strict';var log=[];
g.BANNON_REPLAY_LOG={record:function(e){var r={t:Date.now(),family:e.family||null,name:e.name||null,motion_id:e.motion_id||null,zone:e.zone||null,input:e.input||null,result:e.result||null,variation:e.variation||null,contact:e.contact||null};log.push(r);return r;},
all:function(){return log.slice();},clear:function(){log=[];},
export:function(){return JSON.stringify({schema:'bannon/replay-log/v1',entries:log});}};
if(typeof module!=='undefined')module.exports=g.BANNON_REPLAY_LOG;})(typeof window!=='undefined'?window:globalThis);
