// Web Audio API Sound Synthesizer for retro arcade sound effects and procedural BGM
// Safe to call anywhere, handles browser autoplay restrictions gracefully

let audioCtx: AudioContext | null = null;
let isMuted = false;

// BGM Scheduler state
let bgmInterval: any = null;
let bgmNoteIndex = 0;
let currentBgmType: 'normal' | 'chase' | 'none' = 'none';

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function toggleMute(muted: boolean) {
  isMuted = muted;
  if (isMuted) {
    stopBGM();
  } else if (currentBgmType !== 'none') {
    // Resume BGM if unmuted and was active
    startBGM(currentBgmType);
  }
}

export function playClickSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.05);
    
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.05);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playJumpSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playLandingSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(100, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playCorrectSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
    osc1.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.08); // E5
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.50, audioCtx.currentTime); // C6
    
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
    
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc1.start();
    osc2.start();
    osc1.stop(audioCtx.currentTime + 0.25);
    osc2.stop(audioCtx.currentTime + 0.25);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playIncorrectSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, audioCtx.currentTime); // A3
    osc.frequency.linearRampToValueAtTime(110, audioCtx.currentTime + 0.3); // A2
    
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playCollisionSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, audioCtx.currentTime + 0.4);
    
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playCoinSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, audioCtx.currentTime); // B5
    osc.frequency.setValueAtTime(1318.51, audioCtx.currentTime + 0.08); // E6
    
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playPowerupSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(330, audioCtx.currentTime);
    osc.frequency.setValueAtTime(440, audioCtx.currentTime + 0.06);
    osc.frequency.setValueAtTime(554, audioCtx.currentTime + 0.12);
    osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.18);
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.24);
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.35);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playGameOverSound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(60, audioCtx.currentTime + 0.8);
    
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.8);
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

export function playVictorySound() {
  if (isMuted) return;
  try {
    initAudio();
    if (!audioCtx) return;
    
    const now = audioCtx.currentTime;
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50]; // C5 to C6 major scale
    
    notes.forEach((freq, idx) => {
      const osc = audioCtx!.createOscillator();
      const gain = audioCtx!.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      
      gain.gain.setValueAtTime(0.08, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.25);
      
      osc.connect(gain);
      gain.connect(audioCtx!.destination);
      
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.25);
    });
  } catch (e) {
    console.warn('Audio play failed:', e);
  }
}

// Procedural Background Music (BGM) loop using basic synthesized notes
export function startBGM(type: 'normal' | 'chase') {
  currentBgmType = type;
  if (isMuted) return;
  
  try {
    initAudio();
    if (!audioCtx) return;
    
    stopBGM(); // stop any current loop
    
    const normalSequence = [
      220.00, 261.63, 329.63, 392.00, // A3, C4, E4, G4
      440.00, 392.00, 329.63, 261.63  // A4, G4, E4, C4
    ];
    
    const chaseSequence = [
      110.00, 110.00, 130.81, 146.83, // A2, A2, C3, D3
      110.00, 110.00, 123.47, 116.54  // A2, A2, B2, Bb2
    ];
    
    const sequence = type === 'normal' ? normalSequence : chaseSequence;
    const intervalTime = type === 'normal' ? 320 : 180;
    
    bgmInterval = setInterval(() => {
      try {
        if (isMuted || !audioCtx) return;
        
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = type === 'normal' ? 'triangle' : 'sawtooth';
        const baseFreq = sequence[bgmNoteIndex % sequence.length];
        
        osc.frequency.setValueAtTime(baseFreq, audioCtx.currentTime);
        
        // Soft sub-bass arpeggio
        gain.gain.setValueAtTime(type === 'normal' ? 0.04 : 0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (type === 'normal' ? 0.3 : 0.15));
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + (type === 'normal' ? 0.3 : 0.15));
        
        bgmNoteIndex++;
      } catch (err) {
        // Safe catch
      }
    }, intervalTime);
  } catch (e) {
    console.warn('BGM failed to start:', e);
  }
}

export function stopBGM() {
  if (bgmInterval) {
    clearInterval(bgmInterval);
    bgmInterval = null;
  }
}
