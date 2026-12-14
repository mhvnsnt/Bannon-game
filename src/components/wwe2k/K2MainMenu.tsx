// K2MainMenu.tsx — Bannon's main menu, laid out the way 2K26 lays out its
// own: tile groups (HOME / CREATE / EXTRAS / ONLINE) from the real 2K26
// tile names (UI/Assets/MainMenu/TileAssets/MM_Tile_*), in the K2 kit.
//
// 2K26 UI pull (workstream 4 of the FULL 2K26 PULL), 2026-11-20.
//
// Every tile comes from K26_MAIN_MENU (src/data/wwe2k26_ui.ts). A tile the
// player can actually use is bright and clickable; a tile Bannon has no
// version of is dimmed with its honest note — never a button that goes
// nowhere. (The old menu's Career / Universe / God Within buttons all
// dumped the player into a bare match; those modes now reach the engine's
// real mode doors through the parent's onTile handler.)
import { K26_MAIN_MENU, type K26MenuTile } from '../../data/wwe2k26_ui';
import { K2_COLORS, K2_RED } from './k2Theme';
import { K2Prompts } from './K2Prompts';
import { K2Shell } from './K2Shell';

function Tile({ tile, onTile }: { tile: K26MenuTile; onTile: (t: K26MenuTile) => void }) {
  const live = tile.status === 'wired' || tile.status === 'bannon-analogue';
  return (
    <button
      type="button"
      disabled={!live}
      onClick={() => onTile(tile)}
      title={live ? tile.note : `${tile.label} — ${tile.note}`}
      style={{
        background: live ? K2_COLORS.panel : K2_COLORS.panelDark,
        border: `1px solid ${live ? K2_COLORS.panelBorder : 'rgba(255,255,255,0.04)'}`,
        opacity: live ? 1 : 0.45,
        cursor: live ? 'pointer' : 'not-allowed',
        textAlign: 'left',
      }}
      className="rounded-md px-4 py-3 min-h-[76px] flex flex-col justify-center gap-1 transition-all hover:-translate-y-0.5"
      onMouseEnter={(e) => {
        if (live) (e.currentTarget as HTMLButtonElement).style.borderColor = K2_RED;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = live
          ? K2_COLORS.panelBorder
          : 'rgba(255,255,255,0.04)';
      }}
    >
      <span className="text-[15px] font-black uppercase tracking-wider text-white leading-none">
        {tile.label}
      </span>
      <span className="text-[11px] font-bold leading-snug" style={{ color: K2_COLORS.muted }}>
        {tile.note}
      </span>
      {tile.status === 'bannon-analogue' && (
        <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: K2_RED }}>
          Bannon version
        </span>
      )}
      {!live && (
        <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: K2_COLORS.faint }}>
          {tile.status === 'planned' ? 'Coming soon' : 'Not in Bannon'}
        </span>
      )}
    </button>
  );
}

export function K2MainMenu({ onTile }: { onTile: (t: K26MenuTile) => void }) {
  return (
    <K2Shell
      title="Main Menu"
      breadcrumb="HOME"
      brandSuffix={null}
      fullWidth
      prompts={[
        { key: 'A', color: 'green', label: 'Select' },
        { key: 'B', color: 'red', label: 'Back' },
        { key: 'Y', color: 'white', label: '2K26 tile layout — Bannon destinations' },
      ]}
    >
      <div className="space-y-6 pb-2">
        {K26_MAIN_MENU.map((group) => (
          <section key={group.group}>
            <div
              className="text-[11px] font-black uppercase tracking-[0.22em] mb-2 flex items-center gap-2"
              style={{ color: K2_COLORS.muted }}
            >
              <span style={{ color: K2_RED }}>▮</span> {group.group}
            </div>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
              {group.tiles.map((tile) => (
                <Tile key={tile.tile} tile={tile} onTile={onTile} />
              ))}
            </div>
          </section>
        ))}
        <div className="pt-2">
          <K2Prompts
            prompts={[
              { key: 'X', color: 'white', label: 'Tiles follow 2K26\u2019s MainMenu TileAssets; dimmed tiles are modes Bannon does not have yet.' },
            ]}
          />
        </div>
      </div>
    </K2Shell>
  );
}
