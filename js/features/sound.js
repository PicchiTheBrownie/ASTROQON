let audio=null,beeper=null;
function stop(){clearTimeout(beeper);beeper=null}
function beep(){const m=num(cur().miss);if(m==null)return stop();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=700;g.gain.value=.08;o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.08);beeper=setTimeout(beep,Math.max(150,Math.min(2000,m/2)))}
