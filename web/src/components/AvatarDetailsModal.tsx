import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, Copy, CheckCircle2, Video, Image as ImageIcon, Play, Pause, 
  ChevronLeft, ChevronRight, Info, Sparkles, AlertCircle, Maximize2, Download
} from 'lucide-react';

import { supabase } from '../supabaseClient';

interface Avatar {
  id: string;
  nome_avatar: string;
  genero: string;
  faixa_etaria: string;
  estilo: string;
  nichos: string[];
  caminho_relativo: string;
  caminho_ficha?: string;
  prompt_descritivo: string;
  prompt_video: string;
  fala_video: string;
  video_demo_path?: string;
  is_free: boolean;
}


const AVATAR_GROUPS = [
  ['avatar_180', 'avatar_181', 'avatar_182'], // Agatha, Alana, Alicia
  ['avatar_158', 'avatar_159', 'avatar_160'], // Nara, Neusa, Paula
  ['avatar_215', 'avatar_216', 'avatar_258'], // Iris, Isadora, avatar_258
  ['avatar_241', 'avatar_242'],               // Patrícia
  ['avatar_243', 'avatar_244'],               // Micaela
  ['avatar_245', 'avatar_246'],               // Mirian
  ['avatar_247', 'avatar_248'],               // Monique
  ['avatar_249', 'avatar_250'],               // Augusto
  ['avatar_214', 'avatar_251'],               // Iolanda
  ['avatar_223', 'avatar_255', 'avatar_261'], // Lis
  ['avatar_227', 'avatar_265'],               // Maisa
  ['avatar_228', 'avatar_267'],               // Maju
  ['avatar_239', 'avatar_240', 'avatar_268'], // Maya
  ['avatar_226', 'avatar_270'],               // Mabel
];

const sanitizeText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/\bAlana\b/g, 'Agatha')
    .replace(/\balana\b/g, 'agatha')
    .replace(/\bAlicia\b/g, 'Agatha')
    .replace(/\balicia\b/g, 'agatha')
    .replace(/\bNeusa\b/g, 'Nara')
    .replace(/\bneusa\b/g, 'nara')
    .replace(/\bPaula\b/g, 'Nara')
    .replace(/\bpaula\b/g, 'nara')
    .replace(/\bIsadora\b/g, 'Iris')
    .replace(/\bisadora\b/g, 'iris');
};

interface AvatarDetailsModalProps {
  avatar: Avatar | null;
  isPremiumUser: boolean;
  onClose: () => void;
  allAvatars: Avatar[];
}

export default function AvatarDetailsModal({ avatar, isPremiumUser, onClose, allAvatars }: AvatarDetailsModalProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'image' | 'video' | 'dialogue'>('image');
  const [poses, setPoses] = useState<string[]>([]);
  const [activePoseIdx, setActivePoseIdx] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [copiedText, setCopiedText] = useState<'desc' | 'vid' | 'dial' | null>(null);
  const [isTipExpanded, setIsTipExpanded] = useState(false);

  // User adjustment states
  const [customSpeech, setCustomSpeech] = useState('');
  const [videoDuration, setVideoDuration] = useState<8 | 10 | 15>(8);
  const [videoFormat, setVideoFormat] = useState<'9:16' | '16:9' | '1:1'>('9:16');

  // Close modal if a premium avatar is opened by a non-premium user - TEMPORARILY BYPASSED
  const [currentAvatar, setCurrentAvatar] = useState<Avatar | null>(avatar);

  useEffect(() => {
    setCurrentAvatar(avatar);
  }, [avatar]);

  // Find group members
  const groupMembers = useMemo(() => {
    if (!currentAvatar || !allAvatars || allAvatars.length === 0) return [];
    const group = AVATAR_GROUPS.find(g => g.includes(currentAvatar.id));
    if (!group) return [];
    return group
      .map(id => allAvatars.find(a => a.id === id))
      .filter((a): a is Avatar => !!a);
  }, [currentAvatar, allAvatars]);

  const displayName = useMemo(() => {
    if (!currentAvatar) return '';
    if (groupMembers.length > 0 && groupMembers[0]) {
      return groupMembers[0].nome_avatar;
    }
    return currentAvatar.nome_avatar;
  }, [currentAvatar, groupMembers]);

  useEffect(() => {
    if (currentAvatar && !currentAvatar.is_free && !isPremiumUser) {
      // onClose();
    }
  }, [currentAvatar, isPremiumUser, onClose]);

  useEffect(() => {
    if (!currentAvatar) return; // TEMPORARILY BYPASSED (!avatar.is_free && !isPremiumUser)
    const activeAv = currentAvatar;
    
    // Reset states
    setActivePoseIdx(0);
    setVideoUrl(null);
    const initialPoses = [activeAv.caminho_relativo];
    if (activeAv.caminho_ficha) {
      initialPoses.push(activeAv.caminho_ficha);
    }
    setPoses(initialPoses);
    setIsPlayingVideo(false);
    setActiveTab('image');

    // Initialize custom adjustments
    setCustomSpeech(sanitizeText(activeAv.fala_video || ''));
    setVideoDuration(8);
    setVideoFormat('9:16');

    async function loadExtraMedia() {
      setIsLoadingMedia(true);
      try {
        // 1. Buscar poses extras
        const { data: posesData, error: posesError } = await supabase
          .from('avatar_poses')
          .select('media_path')
          .eq('avatar_id', activeAv.id)
          .order('pose_number', { ascending: true });

        if (!posesError && posesData && posesData.length > 0) {
          const paths = posesData.map((p: any) => p.media_path);
          const { data: signedPoses, error: signedPosesError } = await supabase.storage
            .from('avatars-media')
            .createSignedUrls(paths, 3600);

          if (!signedPosesError && signedPoses) {
            const urls = signedPoses.map(s => s.signedUrl).filter((url): url is string => url !== null);
            const allPoses = [activeAv.caminho_relativo, ...urls];
            if (activeAv.caminho_ficha && !allPoses.includes(activeAv.caminho_ficha)) {
              allPoses.push(activeAv.caminho_ficha);
            }
            setPoses(allPoses);
          }
        }


        // 2. Buscar vídeo demo
        if (activeAv.video_demo_path) {
          const { data: signedVideo, error: videoError } = await supabase.storage
            .from('avatars-media')
            .createSignedUrl(activeAv.video_demo_path, 3600);

          if (!videoError && signedVideo) {
            setVideoUrl(signedVideo.signedUrl);
          }
        } else {
          // Fallback para caminho local se houver
          const ext = activeAv.caminho_relativo.includes('.png') ? '.png' : '.jpg';
          const localVid = activeAv.caminho_relativo.replace(ext, '.mp4');
          if (!localVid.startsWith('http')) {
            setVideoUrl(localVid);
          }
        }
      } catch (err) {
        console.error('Erro ao carregar mídia extra do avatar:', err);
      } finally {
        setIsLoadingMedia(false);
      }
    }

    loadExtraMedia();
  }, [currentAvatar, isPremiumUser, onClose]);

  // Ideal character limit by duration:
  // 8s: ~110 chars | 10s: ~140 chars | 15s: ~210 chars
  const maxIdealChars = videoDuration === 8 ? 110 : videoDuration === 10 ? 140 : 210;
  const isSpeechOverLimit = customSpeech.length > maxIdealChars;

  const getDynamicVideoPrompt = () => {
    if (!currentAvatar) return '';
    let prompt = sanitizeText(currentAvatar.prompt_video || '');

    // Replace dialogue in prompt
    const dialoguePrefix = 'Dialogue in Brazilian Portuguese:';
    if (prompt.includes(dialoguePrefix)) {
      const idx = prompt.indexOf(dialoguePrefix);
      const nextNewline = prompt.indexOf('\n', idx);
      const endIdx = nextNewline !== -1 ? nextNewline : prompt.length;
      prompt = prompt.substring(0, idx) + `${dialoguePrefix} "${customSpeech}"` + prompt.substring(endIdx);
    } else {
      prompt += `\nDialogue in Brazilian Portuguese: "${customSpeech}"`;
    }

    // Replace duration
    const durationRegex = /Duration:\s*\d+\s*seconds?/i;
    if (durationRegex.test(prompt)) {
      prompt = prompt.replace(durationRegex, `Duration: ${videoDuration} seconds`);
    } else {
      prompt += ` Duration: ${videoDuration} seconds.`;
    }

    // Replace format
    const formatRegex = /(Vertical format 9:16|Horizontal format 16:9|Square format 1:1|format \d+:\d+|aspect ratio \d+:\d+)/i;
    let formatStr = 'Vertical format 9:16';
    if (videoFormat === '16:9') formatStr = 'Horizontal format 16:9';
    if (videoFormat === '1:1') formatStr = 'Square format 1:1';
    
    if (formatRegex.test(prompt)) {
      prompt = prompt.replace(formatRegex, formatStr);
    } else {
      prompt += ` ${formatStr}.`;
    }
    return prompt;
  };

  const getDynamicImagePrompt = () => {
    if (!currentAvatar) return '';
    let prompt = sanitizeText(currentAvatar.prompt_descritivo || '');

    // Replace aspect ratio
    const aspectRegex = /(\d+:\d+\s*aspect\s*ratio|aspect\s*ratio\s*\d+:\d+|--ar\s*\d+:\d+)/i;
    let aspectStr = '9:16 aspect ratio';
    if (videoFormat === '16:9') aspectStr = '16:9 aspect ratio';
    if (videoFormat === '1:1') aspectStr = '1:1 aspect ratio';

    if (aspectRegex.test(prompt)) {
      prompt = prompt.replace(aspectRegex, aspectStr);
    } else {
      prompt += `, ${aspectStr}`;
    }
    return prompt;
  };

  // Fechar com a tecla Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!currentAvatar) return null; // TEMPORARILY BYPASSED (!avatar.is_free && !isPremiumUser)

  const handleCopy = (text: string, type: 'desc' | 'vid' | 'dial') => {
    navigator.clipboard.writeText(text);
    setCopiedText(type);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const nextPose = () => {
    setActivePoseIdx((prev) => (prev + 1) % poses.length);
  };

  const prevPose = () => {
    setActivePoseIdx((prev) => (prev - 1 + poses.length) % poses.length);
  };

  const nextGroupMember = () => {
    if (groupMembers.length <= 1) return;
    const currentIdx = groupMembers.findIndex(m => m.id === currentAvatar.id);
    const nextIdx = (currentIdx + 1) % groupMembers.length;
    setCurrentAvatar(groupMembers[nextIdx]);
  };

  const prevGroupMember = () => {
    if (groupMembers.length <= 1) return;
    const currentIdx = groupMembers.findIndex(m => m.id === currentAvatar.id);
    const prevIdx = (currentIdx - 1 + groupMembers.length) % groupMembers.length;
    setCurrentAvatar(groupMembers[prevIdx]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] md:max-h-[85vh] z-10 animate-in zoom-in-95 duration-200">
        
        {/* Action Buttons (Download, Maximize & Close) */}
        <div className="absolute top-4 right-4 flex gap-2 z-30">
          <button 
            onClick={async () => {
              try {
                const imgToDownload = poses[activePoseIdx] || currentAvatar.caminho_relativo;
                const response = await fetch(imgToDownload);
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = `${displayName.toLowerCase().replace(/\s+/g, '_')}_pose_${activePoseIdx + 1}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(blobUrl);
              } catch (e) {
                const imgToDownload = poses[activePoseIdx] || currentAvatar.caminho_relativo;
                window.open(imgToDownload, '_blank');
              }
            }}
            className="bg-white/80 hover:bg-white text-zinc-700 hover:text-black p-2 rounded-full shadow-md transition-all border border-border-light/40 flex items-center justify-center"
            title="Baixar Imagem Atual"
          >
            <Download className="h-5 w-5" />
          </button>
          <button 
            onClick={() => navigate(`/avatar/${currentAvatar.id}`)}
            className="bg-white/80 hover:bg-white text-zinc-700 hover:text-black p-2 rounded-full shadow-md transition-all border border-border-light/40 flex items-center justify-center"
            title="Expandir para Página Completa"
          >
            <Maximize2 className="h-5 w-5" />
          </button>
          <button 
            onClick={onClose}
            className="bg-white/80 hover:bg-white text-zinc-700 hover:text-black p-2 rounded-full shadow-md transition-all border border-border-light/40 flex items-center justify-center"
            title="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>


        {/* Coluna Esquerda: Mídia (Imagem/Vídeo) */}
        <div className="w-full md:w-[45%] bg-zinc-950 flex flex-col relative aspect-[4/5] md:aspect-auto">
          
          {activeTab === 'image' ? (
            /* Visualizador de Imagens (Poses ou Variações) */
            <div className="relative flex-grow flex items-center justify-center overflow-hidden group select-none">
              <img 
                src={poses[activePoseIdx]} 
                alt={`${displayName} pose`} 
                className="w-full h-full object-cover"
              />

              {groupMembers.length > 1 ? (
                <>
                  <button 
                    onClick={prevGroupMember}
                    className="absolute left-4 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                    title="Visual Anterior"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={nextGroupMember}
                    className="absolute right-4 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                    title="Próximo Visual"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Indicador de Bolinhas para Variações */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm z-20">
                    {groupMembers.map((member) => (
                      <div 
                        key={member.id}
                        onClick={() => setCurrentAvatar(member)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          member.id === currentAvatar.id ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : poses.length > 1 ? (
                <>
                  <button 
                    onClick={prevPose}
                    className="absolute left-4 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                    title="Pose Anterior"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={nextPose}
                    className="absolute right-4 bg-black/40 hover:bg-black/60 text-white p-2.5 rounded-full backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
                    title="Próxima Pose"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Indicador de Bolinhas para Poses */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm z-20">
                    {poses.map((_, idx) => (
                      <div 
                        key={idx}
                        onClick={() => setActivePoseIdx(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === activePoseIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            /* Player de Vídeo Selfie */
            <div className="relative flex-grow flex items-center justify-center bg-black overflow-hidden">
              {videoUrl ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <video 
                    src={videoUrl}
                    className="w-full h-full object-cover"
                    loop
                    playsInline
                    onClick={() => setIsPlayingVideo(!isPlayingVideo)}
                    ref={(el) => {
                      if (el) {
                        if (isPlayingVideo) el.play().catch(() => {});
                        else el.pause();
                      }
                    }}
                  />
                  <button 
                    onClick={() => setIsPlayingVideo(!isPlayingVideo)}
                    className="absolute bg-white/95 text-zinc-800 hover:scale-105 p-4 rounded-full shadow-lg transition-transform focus:outline-none"
                  >
                    {isPlayingVideo ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current ml-0.5" />}
                  </button>
                </div>
              ) : (
                <div className="text-zinc-500 text-center flex flex-col items-center p-6 gap-2">
                  <Video className="h-10 w-10 text-zinc-600 animate-pulse" />
                  <p className="text-sm font-semibold">Vídeo demonstrativo indisponível</p>
                </div>
              )}
            </div>
          )}

          {/* Abas de mídia (Imagem vs Vídeo) na base da coluna esquerda */}
          {videoUrl && (
            <div className="absolute bottom-4 right-4 flex gap-2 bg-black/40 backdrop-blur-md p-1 rounded-full border border-white/10 z-20">
              <button 
                onClick={() => setActiveTab('image')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'image' ? 'bg-white text-black' : 'text-white/80 hover:text-white'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Foto
              </button>
              <button 
                onClick={() => setActiveTab('video')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'video' ? 'bg-white text-black' : 'text-white/80 hover:text-white'
                }`}
              >
                <Video className="h-3.5 w-3.5" />
                Selfie Vídeo
              </button>
            </div>
          )}
        </div>

        {/* Coluna Direita: Informações e Prompts */}
        <div className="w-full md:w-[55%] p-6 sm:p-8 flex flex-col overflow-y-auto max-h-[50vh] md:max-h-none">
          <div className="flex flex-col gap-4">
            
            {/* Cabeçalho */}
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent bg-accent/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                Avatar de Alta Conversão
              </span>
              <h2 className="font-sans font-extrabold text-2xl sm:text-3xl text-zinc-950 mt-2">
                {displayName}
              </h2>
              
              {/* Tags de nichos e características */}
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-800">
                  {currentAvatar.genero}
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-800">
                  {currentAvatar.faixa_etaria}
                </span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-accent/5 text-accent border border-accent/15">
                  {currentAvatar.estilo}
                </span>
                {currentAvatar.nichos.map((niche, idx) => (
                  <span key={idx} className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-zinc-50 border border-zinc-100 text-zinc-600">
                    {niche}
                  </span>
                ))}
              </div>

              {/* Seletor de Variações */}
              {groupMembers.length > 1 && (
                <div className="mt-4 flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Variações do Avatar</span>
                  <div className="flex flex-wrap gap-2">
                    {groupMembers.map((member, index) => {
                      const isActive = member.id === currentAvatar.id;
                      return (
                        <button
                          key={member.id}
                          onClick={() => setCurrentAvatar(member)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                            isActive
                              ? 'bg-accent border-accent text-white shadow-sm shadow-accent/15'
                              : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100'
                          }`}
                        >
                          <span>Visual {index + 1}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-zinc-200/60 text-zinc-500'
                          }`}>
                            {member.estilo}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <hr className="border-border-light/60" />

            {/* Seções de Prompt */}
            <div className="flex flex-col gap-5">
              
              {/* Apresentação do Personagem (Sem botão de copiar, estático) */}
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-bold text-zinc-900">Apresentação</h4>
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 text-[13.5px] text-zinc-700 font-medium leading-relaxed italic">
                  "{sanitizeText(currentAvatar.fala_video)}"
                </div>
              </div>

              {/* Prompt de Imagem */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Prompt de Imagem</h4>
                    <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                      Nano banana 2, Nano banana pro, Gpt image 2, Midjourney ...
                    </p>
                  </div>
                  <button 
                    onClick={() => handleCopy(getDynamicImagePrompt(), 'desc')}
                    className={`flex items-center gap-1.5 text-xs font-bold transition-all px-2.5 py-1.5 rounded-lg border ${
                      copiedText === 'desc' 
                        ? 'text-emerald-600 bg-emerald-50 border-emerald-200' 
                        : 'text-zinc-600 border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50'
                    }`}
                  >
                    {copiedText === 'desc' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedText === 'desc' ? 'Copiado!' : 'Copiar prompt'}
                  </button>
                </div>
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 text-[13px] text-zinc-600 font-mono leading-normal max-h-40 overflow-y-auto custom-scrollbar">
                  {getDynamicImagePrompt()}
                </div>
              </div>

              {/* Prompt de Vídeo */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Prompt de Vídeo Selfie</h4>
                    <p className="text-[11px] text-zinc-500 font-medium mt-0.5">
                      Gemini Omni, Veo 3, Sedance 2, Kling, Runway...
                    </p>
                  </div>
                  <button 
                    onClick={() => handleCopy(getDynamicVideoPrompt(), 'vid')}
                    className={`flex items-center gap-1.5 text-xs font-bold transition-all px-2.5 py-1.5 rounded-lg border ${
                      copiedText === 'vid' 
                        ? 'text-emerald-600 bg-emerald-50 border-emerald-200' 
                        : 'text-zinc-600 border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50'
                    }`}
                  >
                    {copiedText === 'vid' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedText === 'vid' ? 'Copiado!' : 'Copiar prompt'}
                  </button>
                </div>
                <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 text-[13px] text-zinc-600 font-mono leading-normal max-h-40 overflow-y-auto custom-scrollbar">
                  {getDynamicVideoPrompt()}
                </div>
              </div>

            </div>

            {/* Ajustes Personalizados do Usuário (Caixa Minimalista Abaixo dos Prompts) */}
            <div className="bg-zinc-50/50 border border-border-light/80 rounded-2xl p-4 flex flex-col gap-4 mt-2">
              <div className="flex flex-col gap-1.5">
                <h4 className="text-sm font-bold text-zinc-900">
                  Ajustar fala do personagem
                </h4>
                <p className="text-[11px] text-zinc-500 leading-normal">
                  Escreva a fala desejada e ajustaremos o seu prompt de vídeo automaticamente.
                  Você também pode copiar o prompt e ajustar manualmente.
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-1">
                {/* Tempo do Vídeo */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Tempo do Vídeo</span>
                  <div className="flex gap-1.5">
                    {([8, 10, 15] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setVideoDuration(t)}
                        className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all border ${
                          videoDuration === t
                            ? 'bg-accent border-accent text-white shadow-sm shadow-accent/15'
                            : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50'
                        }`}
                      >
                        {t}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Formato / Proporção */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Formato</span>
                  <div className="flex gap-1.5">
                    {(['9:16', '16:9', '1:1'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setVideoFormat(fmt)}
                        className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
                          videoFormat === fmt
                            ? 'bg-accent border-accent text-white shadow-sm shadow-accent/15'
                            : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50'
                        }`}
                      >
                        {/* Format icon representation */}
                        <span className={`inline-block border border-current rounded-[2px] transition-all ${
                          fmt === '9:16' ? 'w-2.5 h-4' : fmt === '16:9' ? 'w-4 h-2.5' : 'w-3 h-3'
                        }`} />
                        <span>{fmt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Input de Fala Customizada */}
              <div className="flex flex-col gap-1.5 mt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Texto da Fala</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isSpeechOverLimit 
                      ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                      : 'bg-zinc-100 text-zinc-500'
                  }`}>
                    {customSpeech.length} / {maxIdealChars} c.
                  </span>
                </div>
                <textarea
                  value={customSpeech}
                  onChange={(e) => setCustomSpeech(e.target.value)}
                  placeholder="Escreva a nova fala do avatar..."
                  rows={4}
                  className="w-full py-2.5 px-3.5 text-xs font-medium text-zinc-800 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent bg-white resize-none h-28"
                />
                {isSpeechOverLimit && (
                  <p className="text-[10px] font-bold text-amber-700 leading-tight flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    Aviso: Para {videoDuration}s, o tamanho ideal é até {maxIdealChars} caracteres.
                  </p>
                )}
              </div>
            </div>

            {/* Dica de Consistência (Retrátil Minimalista) */}
            <div className="mt-2 transition-all duration-300">
              <button 
                onClick={() => setIsTipExpanded(!isTipExpanded)}
                className="flex items-center gap-1 text-xs font-bold text-zinc-500 hover:text-zinc-800 focus:outline-none select-none transition-colors"
              >
                <span>Dica de Consistência</span>
                <ChevronRight className={`h-3.5 w-3.5 transition-transform duration-200 ${isTipExpanded ? 'rotate-90' : ''}`} />
              </button>
              {isTipExpanded && (
                <p className="mt-2 text-xs text-zinc-600 leading-relaxed font-semibold">
                  Ao gerar uma nova imagem usando apenas o prompt, a IA criará um personagem parecido e no mesmo cenário, mas será uma nova pessoa. Se você deseja usar exatamente o mesmo rosto em suas criações, baixe a imagem do avatar no site e anexe-a como referência de imagem (Image-to-Video) no seu gerador de vídeo.
                </p>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
