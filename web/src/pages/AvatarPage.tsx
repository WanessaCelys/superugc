import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Copy, CheckCircle2, Video, Image as ImageIcon, Play, Pause, 
  Info, Sparkles, AlertCircle, ChevronRight
} from 'lucide-react';
import { supabase } from '../supabaseClient';
import avatarsData from '../avatarsData.json';
import Navbar from '../components/Navbar';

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

export default function AvatarPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [allAvatars, setAllAvatars] = useState<Avatar[]>([]);
  const [currentAvatar, setCurrentAvatar] = useState<Avatar | null>(null);
  const [poses, setPoses] = useState<string[]>([]);
  const [activePoseIdx, setActivePoseIdx] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [copiedText, setCopiedText] = useState<'desc' | 'vid' | 'dial' | null>(null);
  const [isTipExpanded, setIsTipExpanded] = useState(false);

  // User adjustments
  const [customSpeech, setCustomSpeech] = useState('');
  const [videoDuration, setVideoDuration] = useState<8 | 10 | 15>(8);
  const [videoFormat, setVideoFormat] = useState<'9:16' | '16:9' | '1:1'>('9:16');

  // Load all avatars from DB/JSON to build groups
  useEffect(() => {
    async function fetchAll() {
      try {
        const { data, error } = await supabase
          .from('avatars')
          .select('*')
          .order('avatar_id', { ascending: true });

        if (error) throw error;
        if (!data || data.length === 0) throw new Error('No data');

        const mapped = data.map((item: any) => {
          const ext = item.media_path ? item.media_path.substring(item.media_path.lastIndexOf('.')) : '.png';
          const fallbackPath = `Avatares/${item.gender}/${item.age_group}/${item.style}/${item.avatar_id}${ext}`;
          return {
            id: item.avatar_id,
            nome_avatar: item.avatar_name,
            genero: item.gender,
            faixa_etaria: item.age_group,
            estilo: item.style,
            nichos: item.niches || [],
            prompt_descritivo: item.prompt_description,
            prompt_video: item.video_prompt,
            fala_video: item.dialogue_pt_br,
            media_path: item.media_path,
            video_demo_path: item.video_demo_path,
            caminho_relativo: fallbackPath,
            is_free: item.is_free ?? false,
          };
        });

        // Get Signed URLs in batch
        try {
          const paths = data.map((item: any) => item.media_path);
          const { data: signedData } = await supabase.storage
            .from('avatars-media')
            .createSignedUrls(paths, 3600);

          if (signedData) {
            const signedMap = new Map(signedData.map(s => [s.path, s.signedUrl]));
            mapped.forEach(item => {
              const url = signedMap.get(item.media_path);
              if (url) item.caminho_relativo = url;
            });
          }
        } catch (e) {}

        setAllAvatars(mapped);
      } catch (err) {
        // Fallback
        const fallbackMapped = (avatarsData as any[]).map(x => ({
          id: x.id,
          nome_avatar: x.nome_avatar,
          genero: x.genero,
          faixa_etaria: x.faixa_etaria,
          estilo: x.estilo,
          nichos: x.nichos || [],
          prompt_descritivo: x.prompt_descritivo,
          prompt_video: x.prompt_video,
          fala_video: x.fala_video,
          caminho_relativo: x.caminho_relativo,
          caminho_ficha: x.caminho_ficha,
          is_free: x.is_free ?? false,
        }));

        setAllAvatars(fallbackMapped);
      }
    }
    fetchAll();
  }, []);

  // Set current avatar when allAvatars load or ID parameter changes
  useEffect(() => {
    if (allAvatars.length === 0 || !id) return;
    const found = allAvatars.find(a => a.id === id);
    if (found) {
      setCurrentAvatar(found);
      setIsLoading(false);
    }
  }, [id, allAvatars]);

  // Find group members
  const groupMembers = useMemo(() => {
    if (!currentAvatar || allAvatars.length === 0) return [];
    const group = AVATAR_GROUPS.find(g => g.includes(currentAvatar.id));
    if (!group) return [currentAvatar]; // If no group, just return self
    return group
      .map(gId => allAvatars.find(a => a.id === gId))
      .filter((a): a is Avatar => !!a);
  }, [currentAvatar, allAvatars]);

  const displayName = useMemo(() => {
    if (!currentAvatar) return '';
    if (groupMembers.length > 0 && groupMembers[0]) {
      return groupMembers[0].nome_avatar;
    }
    return currentAvatar.nome_avatar;
  }, [currentAvatar, groupMembers]);

  // Reset and load active media when currentAvatar changes
  useEffect(() => {
    if (!currentAvatar) return;
    const activeAv = currentAvatar;

    setActivePoseIdx(0);
    setVideoUrl(null);
    setPoses([activeAv.caminho_relativo]);
    setIsPlayingVideo(false);

    setCustomSpeech(sanitizeText(activeAv.fala_video || ''));
    setVideoDuration(8);
    setVideoFormat('9:16');

    async function loadExtraMedia() {
      try {
        const { data: posesData, error: posesError } = await supabase
          .from('avatar_poses')
          .select('media_path')
          .eq('avatar_id', activeAv.id)
          .order('pose_number', { ascending: true });

        if (!posesError && posesData && posesData.length > 0) {
          const paths = posesData.map((p: any) => p.media_path);
          const { data: signedPoses } = await supabase.storage
            .from('avatars-media')
            .createSignedUrls(paths, 3600);

          if (signedPoses) {
            const urls = signedPoses.map(s => s.signedUrl).filter((url): url is string => url !== null);
            setPoses([activeAv.caminho_relativo, ...urls]);
          }
        }

        if (activeAv.video_demo_path) {
          const { data: signedVideo } = await supabase.storage
            .from('avatars-media')
            .createSignedUrl(activeAv.video_demo_path, 3600);

          if (signedVideo) {
            setVideoUrl(signedVideo.signedUrl);
          }
        } else {
          const ext = activeAv.caminho_relativo.includes('.png') ? '.png' : '.jpg';
          const localVid = activeAv.caminho_relativo.replace(ext, '.mp4');
          if (!localVid.startsWith('http')) {
            setVideoUrl(localVid);
          }
        }
      } catch (err) {}
    }
    loadExtraMedia();
  }, [currentAvatar]);

  const maxIdealChars = videoDuration === 8 ? 110 : videoDuration === 10 ? 140 : 210;
  const isSpeechOverLimit = customSpeech.length > maxIdealChars;

  const getDynamicVideoPrompt = () => {
    if (!currentAvatar) return '';
    let prompt = sanitizeText(currentAvatar.prompt_video || '');
    const dialoguePrefix = 'Dialogue in Brazilian Portuguese:';
    if (prompt.includes(dialoguePrefix)) {
      const idx = prompt.indexOf(dialoguePrefix);
      const nextNewline = prompt.indexOf('\n', idx);
      const endIdx = nextNewline !== -1 ? nextNewline : prompt.length;
      prompt = prompt.substring(0, idx) + `${dialoguePrefix} "${customSpeech}"` + prompt.substring(endIdx);
    } else {
      prompt += `\nDialogue in Brazilian Portuguese: "${customSpeech}"`;
    }

    const durationRegex = /Duration:\s*\d+\s*seconds?/i;
    if (durationRegex.test(prompt)) {
      prompt = prompt.replace(durationRegex, `Duration: ${videoDuration} seconds`);
    } else {
      prompt += ` Duration: ${videoDuration} seconds.`;
    }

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

  const handleCopy = (text: string, type: 'desc' | 'vid' | 'dial') => {
    navigator.clipboard.writeText(text);
    setCopiedText(type);
    setTimeout(() => setCopiedText(null), 2000);
  };

  if (isLoading || !currentAvatar) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Navbar />
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-grow flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
            <p className="text-sm font-bold text-zinc-500">Carregando dados do avatar...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-grow flex flex-col gap-6">
        
        {/* Navigation header */}
        <div className="flex items-center justify-between pb-4 border-b border-border-light/80">
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-sm font-bold text-zinc-600 hover:text-zinc-950 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Catálogo
          </button>

          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent bg-accent/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
            <Sparkles className="h-3 w-3" />
            Ficha Completa do Personagem
          </span>
        </div>

        {/* Main Content Layout: Left Gallery (All Photos Together) vs Right Details */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left Pane: Gallery of All Visual Variations (Displayed together!) */}
          <div className="w-full lg:w-[45%] flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-bold text-zinc-950">Visualizações Disponíveis</h3>
              <p className="text-xs text-zinc-500">Veja todas as variações deste personagem. Clique em qualquer uma para carregar seus prompts e vídeo.</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-4">
              {groupMembers.map((member, idx) => {
                const isActive = member.id === currentAvatar.id;
                
                // Formulate image URL
                const rawPath = member.caminho_relativo || '';
                const memberImgUrl = rawPath.startsWith('http://') || rawPath.startsWith('https://')
                  ? rawPath
                  : `/${encodeURI(rawPath).replace(/#/g, '%23')}`;

                return (
                  <div 
                    key={member.id}
                    onClick={() => setCurrentAvatar(member)}
                    className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 transition-all duration-300 ${
                      isActive 
                        ? 'border-accent shadow-lg shadow-accent/10 scale-[1.02]' 
                        : 'border-zinc-200 hover:border-zinc-400 hover:scale-[1.01]'
                    }`}
                  >
                    <div className="aspect-[4/5] bg-zinc-900 w-full overflow-hidden">
                      <img 
                        src={memberImgUrl} 
                        alt={`${displayName} ${member.estilo}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {/* Badge Overlay */}
                    <div className="absolute bottom-3 left-3 right-3 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center justify-between text-white">
                      <span className="text-xs font-bold">Visual {idx + 1}</span>
                      <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded font-medium">{member.estilo}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selfie Video Preview Section */}
            {videoUrl && (
              <div className="mt-4 bg-zinc-950 rounded-2xl overflow-hidden aspect-[16/9] relative flex items-center justify-center">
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
                  className="absolute bg-white/95 text-zinc-800 hover:scale-105 p-3 rounded-full shadow-lg transition-transform focus:outline-none"
                >
                  {isPlayingVideo ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current ml-0.5" />}
                </button>
                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-white text-[11px] font-bold flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5" />
                  Selfie Vídeo Demonstrativo
                </div>
              </div>
            )}
          </div>

          {/* Right Pane: Prompts, Speech Customization, and Info */}
          <div className="w-full lg:w-[55%] bg-white border border-border-light/80 rounded-3xl p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
            
            {/* Header info */}
            <div>
              <h2 className="font-sans font-extrabold text-3xl text-zinc-950">
                {displayName}
              </h2>
              
              <div className="flex flex-wrap gap-1.5 mt-3">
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
            </div>

            <hr className="border-border-light/60" />

            {/* Prompts Section */}
            <div className="flex flex-col gap-5">
              
              {/* Apresentação do Personagem */}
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

            {/* User Customization Panel */}
            <div className="bg-zinc-50/50 border border-border-light/80 rounded-2xl p-4 flex flex-col gap-4">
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
                        <span className={`inline-block border border-current rounded-[2px] transition-all ${
                          fmt === '9:16' ? 'w-2.5 h-4' : fmt === '16:9' ? 'w-4 h-2.5' : 'w-3 h-3'
                        }`} />
                        <span>{fmt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Speech Input */}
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

      </main>
    </div>
  );
}
