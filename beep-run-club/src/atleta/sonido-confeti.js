// El sonido de la celebración, generado al momento (sin archivos de audio): una campanada suave
// de tres notas casi a la vez (do mayor). Sin agudos, para que no canse al oírla cada día.

export function sonidoConfeti(audio, cuando, salida = audio.destination) {
  const suave = audio.createBiquadFilter();
  suave.type = 'lowpass';
  suave.frequency.value = 2200;
  suave.connect(salida);

  [523.25, 659.25, 783.99].forEach((hz, i) => {
    const t = cuando + 0.1 + i * 0.05;
    const nota = audio.createOscillator();
    const volumen = audio.createGain();
    nota.frequency.value = hz;
    volumen.gain.setValueAtTime(0.0001, t);
    volumen.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
    volumen.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    nota.connect(volumen).connect(suave);
    nota.start(t);
    nota.stop(t + 1.32);
  });
}
