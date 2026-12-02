/**
 * Odznaka szablonów na tokenie i dymek po najechaniu. Rysuje je tylko klient MG, więc gracze ich nie widzą:
 * nic nie trafia do danych tokena ani aktora.
 */
import { t } from "./constants.mjs";
import { allTemplates, isManagedTemplate, templateSource, templateTier } from "./forge.mjs";
import { EXTERNAL_BADGE_COLOR, TIER_COLORS, romanTier, summarizeStack } from "./forge-model.mjs";

const BADGE = Symbol("wfrp4e-npc-templates.badge");
let tooltip = null;

function stackOf(token) {
  return summarizeStack(allTemplates(token.actor).map((item) => {
    const managed = isManagedTemplate(item);
    const tier = managed ? templateTier(item) : 0;
    return { name: item.name, tier, external: !managed, source: managed ? "" : templateSource(item) };
  }));
}

function badgeScale() {
  return Math.max(0.6, (canvas.dimensions?.size ?? 100) / 100);
}

function placeBadge(token, badge, scale) {
  const margin = 3 * scale;
  badge.position.set(Math.max(margin, token.w - badge.width - margin), margin);
}

/** Rysuje, zmienia albo usuwa odznakę tokena. */
export function updateBadge(token) {
  if (!game.user.isGM || !token || token.destroyed) return;
  const stack = token.actor ? stackOf(token) : { count: 0 };
  let badge = token[BADGE];
  if (!stack.count) {
    if (badge && !badge.destroyed) badge.destroy({ children: true });
    token[BADGE] = null;
    return;
  }
  const scale = badgeScale();
  const resolution = Math.max(2, window.devicePixelRatio || 1);
  const key = `${stack.signature}@${scale}@${resolution}`;
  if (!badge || badge.destroyed) {
    badge = new PIXI.Container();
    badge.eventMode = "none";
    badge.zIndex = 50;
    token.addChild(badge);
    token[BADGE] = badge;
  }
  if (badge.key !== key) {
    for (const child of badge.removeChildren()) child.destroy();
    const head = stack.tier ? romanTier(stack.tier) : "★";
    const label = new PIXI.Text(stack.count > 1 ? `${head} ×${stack.count}` : head, {
      fontFamily: "Signika",
      fontSize: 13 * scale,
      fontWeight: "700",
      fill: 0xffffff,
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowBlur: 1,
      dropShadowDistance: 1,
      dropShadowAlpha: 0.7
    });
    label.resolution = resolution;
    const padX = 5 * scale;
    const padY = 1 * scale;
    const width = label.width + 2 * padX;
    const height = label.height + 2 * padY;
    const color = stack.tier ? (TIER_COLORS[stack.tier - 1] ?? 0x555555) : EXTERNAL_BADGE_COLOR;
    const background = new PIXI.Graphics();
    background.beginFill(color, 0.96)
      .lineStyle(2 * scale, 0x000000, 0.85)
      .drawRoundedRect(0, 0, width, height, 6 * scale)
      .endFill();
    const inset = 1 * scale;
    background.lineStyle(0.8 * scale, 0xf2e4c8, 0.45)
      .drawRoundedRect(inset, inset, Math.max(1, width - 2 * inset), Math.max(1, height - 2 * inset), Math.max(1, 5 * scale));
    label.position.set(padX, padY);
    badge.addChild(background, label);
    badge.key = key;
  }
  placeBadge(token, badge, scale);
}

/** Szybko aktualizuje wyłącznie pozycję istniejącej odznaki przy przesuwaniu/odświeżaniu tokena. */
export function positionBadge(token) {
  if (!game.user.isGM || !token || token.destroyed) return;
  const badge = token[BADGE];
  if (!badge || badge.destroyed) {
    if (token.actor) updateBadge(token);
    return;
  }
  placeBadge(token, badge, badgeScale());
}

/** Odświeża odznaki wszystkich tokenów aktora na aktywnej scenie. */
export function updateActorBadges(actor) {
  if (!game.user.isGM || !actor) return;
  for (const token of actor.getActiveTokens?.() ?? []) updateBadge(token);
}

export function hideTooltip() {
  tooltip?.remove();
  tooltip = null;
}

/** Dymek ze stosem szablonów po najechaniu na token (tylko MG). */
export function onHoverToken(token, hovered) {
  hideTooltip();
  if (!game.user.isGM || !hovered || !token.actor) return;
  const stack = stackOf(token);
  if (!stack.count) return;
  const rightCorner = canvas.clientCoordinatesFromCanvas({ x: token.x + token.w, y: token.y });
  const leftCorner = canvas.clientCoordinatesFromCanvas({ x: token.x, y: token.y });
  tooltip = document.createElement("aside");
  tooltip.className = "wfrp4e-npc-templates-tooltip";
  tooltip.innerHTML = `<h4>${t("Forge.BadgeTitle")}</h4><ul>${stack.list.map((entry) => {
    const pill = entry.external
      ? `<span class="forge-tier forge-tier-ext"><i class="fa-solid fa-book" aria-hidden="true"></i></span>`
      : `<span class="forge-tier tier-${entry.tier}">${romanTier(entry.tier)}</span>`;
    const source = entry.external && entry.source ? ` <small>(${foundry.utils.escapeHTML(entry.source)})</small>` : "";
    return `<li>${pill}${foundry.utils.escapeHTML(entry.name)}${source}</li>`;
  }).join("")}</ul>`;
  document.body.appendChild(tooltip);
  const rect = tooltip.getBoundingClientRect();
  const maxRight = window.innerWidth - 12;
  let left = Math.round(rightCorner.x + 8);
  if (left + rect.width > maxRight) {
    left = Math.max(8, Math.round(leftCorner.x - rect.width - 8));
  }
  const top = Math.min(Math.max(8, Math.round(rightCorner.y)), Math.max(8, Math.round(window.innerHeight - rect.height - 8)));
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

/** Dymek znika przy przesuwaniu widoku, zmianie sceny lub usunięciu tokena. */
export function installTooltipCleanup() {
  Hooks.on("canvasPan", hideTooltip);
  Hooks.on("canvasTearDown", hideTooltip);
  Hooks.on("deleteToken", hideTooltip);
}
