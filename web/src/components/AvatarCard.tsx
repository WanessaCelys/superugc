import { Image as ImageIcon, Video, CheckCircle2, Bookmark, Download, Lock, Zap } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import businessRules from '../business_rules.json';

interface Avatar {
  id: string;
  nome_avatar: string;
  genero: string;
  faixa_etaria: string;
  estilo: string;
  nichos: string[];
  caminho_relativo: string;
  prompt_descritivo: string;
  prompt_video: string;
  fala_video: string;
  is_free: boolean;
  created_at?: string;
}

interface AvatarCardProps {
  avatar: Avatar;
  isPremiumUser: boolean;
  onOpenDetails: (avatar: Avatar) => void;
  // Optional controlled props for external state management (sidebar/Supabase)
  isSaved?: boolean;
  onSaveToggle?: (avatarId: string, currentState: boolean) => void;
  isNew?: boolean;
}

export default function AvatarCard({ 
  avatar, 
  isPremiumUser, 
  onOpenDetails,
  isSaved: isSavedProp,
  onSaveToggle,
  isNew: isNewProp,
}: AvatarCardProps) {
  const navigate = useNavigate();
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedVideo, setCopiedVideo] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  // Internal state for uncontrolled mode (when no external props passed)
  const [savedInternal, setSavedInternal] = useState(false);

  // Use controlled props if provided, else internal state
  const saved = isSavedProp !== undefined ? isSavedProp : savedInternal;

  // Check if avatar is locked for current user - TEMPORARILY UNLOCKED
  const isLocked = false; // !isPremiumUser && !avatar.is_free;

  // Check if avatar is "new" (uses passed prop or falls back to last 15 days)
  const isNew = isNewProp !== undefined ? isNewProp : (() => {
    if (!avatar.created_at) return false;
    const createdAt = new Date(avatar.created_at);
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);
    return createdAt >= fifteenDaysAgo;
  })();



  // URL da imagem: se for link do Supabase (http/https), usa direto. Caso contrário, assume caminho relativo local
  const rawPath = avatar.caminho_relativo || '';
  const imageUrl = rawPath.startsWith('http://') || rawPath.startsWith('https://')
    ? rawPath
    : `/${encodeURI(rawPath).replace(/#/g, '%23')}`;

  // Formatting Image Prompt with image reference according to business rules
  const getFormattedImagePrompt = () => {
    const basePrompt = avatar.prompt_descritivo || '';
    const refPosition = businessRules.ui.image_reference_position_in_prompt || 'start';

    if (refPosition === 'start') {
      return `${imageUrl} ${basePrompt}`.trim();
    } else if (refPosition === 'end') {
      return `${basePrompt} ${imageUrl}`.trim();
    }
    return basePrompt;
  };

  const handleCopyImagePrompt = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLocked) {
      navigate('/login');
      return;
    }
    const prompt = getFormattedImagePrompt();
    navigator.clipboard.writeText(prompt);
    setCopiedImage(true);
    setTimeout(() => setCopiedImage(false), 2000);
  };

  const handleCopyVideoPrompt = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLocked) {
      navigate('/login');
      return;
    }
    const fullVideoPrompt = avatar.prompt_video || '';
    navigator.clipboard.writeText(fullVideoPrompt);
    setCopiedVideo(true);
    setTimeout(() => setCopiedVideo(false), 2000);
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLocked) {
      navigate('/login');
      return;
    }
    setIsDownloading(true);
    try {
      const filename = `${avatar.nome_avatar.toLowerCase().replace(/\s+/g, '_')}_avatar.png`;
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = `${avatar.nome_avatar.toLowerCase().replace(/\s+/g, '_')}_avatar.png`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setTimeout(() => setIsDownloading(false), 1000);
    }
  };

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSaveToggle) {
      onSaveToggle(avatar.id, saved);
    } else {
      setSavedInternal(prev => !prev);
    }
  };

  const handleCardClick = () => {
    if (isLocked) {
      navigate('/login');
      return;
    }
    onOpenDetails(avatar);
  };

  return (
    <div 
      onClick={handleCardClick}
      className={`saas-card group overflow-hidden cursor-pointer flex flex-col p-3 gap-3 bg-card transition-all duration-300 relative ${
        isLocked ? 'hover:border-red-200' : 'hover:border-accent/40'
      }`}
    >
      {/* Imagem do avatar */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-zinc-100">
        <img 
          src={imageUrl} 
          alt={`Avatar ${avatar.nome_avatar}`}
          className={`w-full h-full object-cover transition-transform duration-700 ${
            isLocked 
              ? 'blur-[18px] scale-105 select-none pointer-events-none' 
              : 'group-hover:scale-105'
          }`}
          style={isLocked ? { opacity: businessRules.security.preview_opacity || 0.3 } : {}}
          loading="lazy"
        />

        {/* Badge "Novo" no canto superior esquerdo */}
        {isNew && !isLocked && (
          <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
            <Zap className="h-2.5 w-2.5 stroke-[2.5]" />
            Novo
          </div>
        )}

        {/* Cadeado centralizado se estiver bloqueado */}
        {isLocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/5 z-10">
            <div className="bg-white/90 backdrop-blur-sm p-3.5 rounded-full shadow-lg border border-border-light flex items-center justify-center text-accent animate-pulse">
              <Lock className="h-6 w-6 fill-current" />
            </div>
            <span className="text-[11px] font-extrabold text-foreground bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full border border-border-light mt-3 uppercase tracking-wider">
              Premium
            </span>
          </div>
        )}

        {/* Ícones de baixar e salvar no canto superior direito (apenas se liberado) */}
        {!isLocked && (
          <div className="absolute top-2 right-2 flex flex-col gap-1.5 z-20">
            <button 
              onClick={handleDownload}
              className="bg-card/90 backdrop-blur-sm p-1.5 rounded-lg shadow-sm hover:bg-card text-foreground transition-colors group/btn"
              title="Baixar imagem do avatar"
            >
              <Download className={`h-4 w-4 text-text-secondary group-hover/btn:text-accent transition-colors ${isDownloading ? 'animate-bounce text-accent' : ''}`} />
            </button>
            <button 
              onClick={handleSave}
              className="bg-card/90 backdrop-blur-sm p-1.5 rounded-lg shadow-sm hover:bg-card text-foreground transition-colors"
              title="Salvar"
            >
              <Bookmark className={`h-4 w-4 transition-colors ${saved ? 'fill-current text-accent' : 'text-text-secondary'}`} />
            </button>
          </div>
        )}
      </div>


      {/* Nome do avatar em destaque */}
      <div className="flex flex-col gap-0.5 px-1 mt-0.5">
        <h3 className="font-sans font-bold text-[16px] text-foreground leading-tight truncate">
          {avatar.nome_avatar}
        </h3>
      </div>

      {/* Botões de copiar prompt */}
      <div className="flex flex-col gap-2 mt-auto">
        <button 
          onClick={handleCopyImagePrompt}
          className={`w-full py-2.5 px-4 rounded-full font-bold text-[13px] flex items-center justify-center gap-2 transition-all duration-300 ${
            isLocked
              ? 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
              : copiedImage 
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                : 'bg-zinc-100/80 text-zinc-800 border border-zinc-200/50 hover:bg-white/40 hover:backdrop-blur-md hover:border-white/60 hover:text-zinc-950 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-md active:translate-y-0 active:scale-95'
          }`}
        >
          {copiedImage ? <CheckCircle2 className="h-4 w-4" /> : isLocked ? <Lock className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
          {copiedImage ? 'Copiado!' : 'Prompt de imagem'}
        </button>

        <button 
          onClick={handleCopyVideoPrompt}
          className={`w-full py-2.5 px-4 rounded-full font-bold text-[13px] flex items-center justify-center gap-2 transition-all duration-300 ${
            isLocked
              ? 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
              : copiedVideo 
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                : 'bg-zinc-100/80 text-zinc-800 border border-zinc-200/50 hover:bg-white/40 hover:backdrop-blur-md hover:border-white/60 hover:text-zinc-950 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-md active:translate-y-0 active:scale-95'
          }`}
        >
          {copiedVideo ? <CheckCircle2 className="h-4 w-4" /> : isLocked ? <Lock className="h-4 w-4" /> : <Video className="h-4 w-4" />}
          {copiedVideo ? 'Copiado!' : 'Prompt de vídeo'}
        </button>
      </div>
    </div>
  );
}
