// Thumb controls. Reports the same letters as the keyboard: l r u d s.
export function makeTouch(onFirst) {
  const held = new Map(), pads = document.getElementById('pads'), steer = document.getElementById('steer');
  let on = false;
  const show = v => { if (on === v) return; on = v; document.body.classList.toggle('touch', v); if (v) onFirst(); };
  const paint = () => { const now = new Set(held.values()); for (const b of pads.querySelectorAll('[data-key]')) b.classList.toggle('held', now.has(b.dataset.key)); };
  const sideOf = e => { const r = steer.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? 'l' : 'r'; };
  const steering = new Set();
  pads.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-key]'), wheel = e.target.closest('#steer'); if (!b && !wheel) return;
    e.preventDefault(); if (wheel) steering.add(e.pointerId);
    held.set(e.pointerId, wheel ? sideOf(e) : b.dataset.key); paint();
  });
  // a steering thumb can roll from one arrow to the other without lifting, and may drift off the buttons
  addEventListener('pointermove', e => { if (steering.has(e.pointerId)) { held.set(e.pointerId, sideOf(e)); paint(); } });
  const drop = e => { steering.delete(e.pointerId); if (held.delete(e.pointerId)) paint(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  addEventListener('contextmenu', e => { if (on) e.preventDefault(); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(true); }, true);
  addEventListener('gesturestart', e => e.preventDefault());            // no pinch zoom mid-race on iPhone
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) { on = true; document.body.classList.add('touch'); }   // the menu is drawn later, by main.js
  return { has(k) { for (const v of held.values()) if (v === k) return true; return false; }, clear() { held.clear(); steering.clear(); paint(); }, hide: () => show(false), get on() { return on; } };
}
