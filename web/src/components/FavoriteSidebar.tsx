import { Heart, Bookmark, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface FavoriteSidebarProps {
  likedCount: number;
  savedCount: number;
  apenasCurtidos: boolean;
  apenasSalvos: boolean;
  onToggleApenasCurtidos: () => void;
  onToggleApenasSalvos: () => void;
  onResetFilters: () => void;
}

export default function FavoriteSidebar({
  likedCount,
  savedCount,
  apenasCurtidos,
  apenasSalvos,
  onToggleApenasCurtidos,
  onToggleApenasSalvos,
  onResetFilters,
}: FavoriteSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <aside className="hidden lg:flex flex-col items-center w-12 shrink-0 sticky top-24">
        <button
          onClick={() => setCollapsed(false)}
          className="mt-2 p-2 rounded-full bg-white border border-border-light shadow-sm hover:border-accent/40 transition-all group"
          title="Expandir favoritos"
        >
          <ChevronRight className="h-4 w-4 text-text-secondary group-hover:text-accent transition-colors" />
        </button>
        
        {/* Curtidos Button (Collapsed) */}
        <button
          onClick={onToggleApenasCurtidos}
          className={`mt-4 p-2 rounded-xl border transition-all relative ${
            apenasCurtidos 
              ? 'bg-accent/5 border-accent text-accent' 
              : 'bg-card border-border-light text-text-secondary hover:border-text-secondary/40 hover:text-foreground'
          }`}
          title={`Curtidos (${likedCount})`}
        >
          <Heart className={`h-4 w-4 ${apenasCurtidos ? 'fill-accent' : ''}`} />
          {likedCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-accent text-white rounded-full w-4.5 h-4.5 flex items-center justify-center">
              {likedCount}
            </span>
          )}
        </button>

        {/* Salvos Button (Collapsed) */}
        <button
          onClick={onToggleApenasSalvos}
          className={`mt-3 p-2 rounded-xl border transition-all relative ${
            apenasSalvos 
              ? 'bg-accent/5 border-accent text-accent' 
              : 'bg-card border-border-light text-text-secondary hover:border-text-secondary/40 hover:text-foreground'
          }`}
          title={`Salvos (${savedCount})`}
        >
          <Bookmark className={`h-4 w-4 ${apenasSalvos ? 'fill-accent' : ''}`} />
          {savedCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 text-[8px] font-bold bg-accent text-white rounded-full w-4.5 h-4.5 flex items-center justify-center">
              {savedCount}
            </span>
          )}
        </button>
      </aside>
    );
  }

  return (
    <aside className="hidden lg:flex flex-col w-[160px] xl:w-[176px] shrink-0 self-start sticky top-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-1">
        <button 
          onClick={onResetFilters}
          className="text-[13px] font-bold text-text-secondary hover:text-foreground transition-colors font-sans text-left"
          title="Limpar filtros da lista"
        >
          Minha Lista
        </button>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1 rounded-lg hover:bg-black/5 transition-colors"
          title="Recolher"
        >
          <ChevronLeft className="h-3.5 w-3.5 text-text-muted" />
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        {/* Curtidos Button */}
        <button
          onClick={onToggleApenasCurtidos}
          className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all text-left ${
            apenasCurtidos 
              ? 'bg-accent/5 border-accent text-accent' 
              : 'bg-card border-border-light text-text-secondary hover:border-text-secondary/40 hover:text-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <Heart className={`h-3.5 w-3.5 ${apenasCurtidos ? 'fill-accent' : ''}`} />
            <span className="text-[11.5px] font-semibold font-sans">Curtidos</span>
          </div>
          {likedCount > 0 && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              apenasCurtidos ? 'bg-accent/15 text-accent' : 'bg-zinc-100 text-text-secondary'
            }`}>
              {likedCount}
            </span>
          )}
        </button>

        {/* Salvos Button */}
        <button
          onClick={onToggleApenasSalvos}
          className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all text-left ${
            apenasSalvos 
              ? 'bg-accent/5 border-accent text-accent' 
              : 'bg-card border-border-light text-text-secondary hover:border-text-secondary/40 hover:text-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <Bookmark className={`h-3.5 w-3.5 ${apenasSalvos ? 'fill-accent' : ''}`} />
            <span className="text-[11.5px] font-semibold font-sans">Salvos</span>
          </div>
          {savedCount > 0 && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              apenasSalvos ? 'bg-accent/15 text-accent' : 'bg-zinc-100 text-text-secondary'
            }`}>
              {savedCount}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
