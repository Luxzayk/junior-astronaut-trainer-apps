const direcciones = new Map([
  ['ArrowLeft', [-1, 0]], ['KeyA', [-1, 0]],
  ['ArrowRight', [1, 0]], ['KeyD', [1, 0]],
  ['ArrowUp', [0, -1]], ['KeyW', [0, -1]],
  ['ArrowDown', [0, 1]], ['KeyS', [0, 1]],
]);

export function entradaMapa(canvas: HTMLCanvasElement, signal: AbortSignal,
  tocar: (x: number, y: number) => void, cancelar: () => void, habilitada = () => true) {
  const teclas = new Set<string>();
  function limpiar() {
    teclas.clear();
  }
  window.addEventListener('keydown', e => {
    if (!habilitada() || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.code === 'Escape') {
      cancelar();
      canvas.focus({ preventScroll: true });
    }
    if (!direcciones.has(e.code)) return;
    e.preventDefault();
    teclas.add(e.code);
  }, { signal });
  window.addEventListener('keyup', e => teclas.delete(e.code), { signal });
  window.addEventListener('blur', limpiar, { signal });
  canvas.addEventListener('pointerdown', e => {
    if (!habilitada() || e.button !== 0 || !e.isPrimary) return;
    canvas.focus({ preventScroll: true });
    const caja = canvas.getBoundingClientRect();
    tocar((e.clientX - caja.left) / caja.width, (e.clientY - caja.top) / caja.height);
  }, { signal });

  return {
    limpiar,
    leer() {
      let x = 0, y = 0;
      for (const codigo of teclas) {
        const [dx, dy] = direcciones.get(codigo)!;
        x += dx;
        y += dy;
      }
      return [Math.sign(x), Math.sign(y)];
    },
  };
}
