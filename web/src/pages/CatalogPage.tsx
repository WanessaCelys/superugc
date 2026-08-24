import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import HorizontalFilters, { Filters } from '../components/HorizontalFilters';
import AvatarCard from '../components/AvatarCard';
import AvatarDetailsModal from '../components/AvatarDetailsModal';
import FavoriteSidebar from '../components/FavoriteSidebar';
import { ShieldAlert } from 'lucide-react';
import { supabase } from '../supabaseClient';
import avatarsData from '../avatarsData.json';
import businessRules from '../business_rules.json';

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

const HIDDEN_VARIANTS = new Set([
  'avatar_181', 'avatar_182', 
  'avatar_159', 'avatar_160', 
  'avatar_216', 'avatar_258',
  'avatar_242', 'avatar_244',
  'avatar_246', 'avatar_248',
  'avatar_250',
  'avatar_251',
  'avatar_255', 'avatar_261',
  'avatar_265',
  'avatar_267',
  'avatar_240', 'avatar_268',
  'avatar_270'
]);

const getRepresentativeId = (id: string) => {
  const group = AVATAR_GROUPS.find(g => g.includes(id));
  return group ? group[0] : id;
};

export default function CatalogPage() {
  const navigate = useNavigate();
  const [allAvatars, setAllAvatars] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);
  const [visibleCount, setVisibleCount] = useState(30); 
  const [filters, setFilters] = useState<Filters>({
    search: '',
    estilo: '',
    genero: '',
    faixa_etaria: '',
    nicho: '',
    cenario: '',
    apenas_novos: false,
  });
  const [selectedAvatar, setSelectedAvatar] = useState<any | null>(null);
  const [apenasCurtidos, setApenasCurtidos] = useState(false);
  const [apenasSalvos, setApenasSalvos] = useState(false);

  // Auth States
  const [userSession, setUserSession] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);

  // Favorites & Saves State
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  // Monitor Auth Session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserSession(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserSession(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Fetch user profile and redirect if subscription is expired
  useEffect(() => {
    async function fetchProfile() {
      if (!userSession) {
        setProfile(null);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userSession.id)
          .single();

        if (error) throw error;
        setProfile(data);

        if (data) {
          // Check expiration
          const isExpiredStatus = data.status === 'Expirado';
          const isExpiredDate = data.status === 'Premium' && 
                                data.access_expires_at && 
                                new Date(data.access_expires_at) < new Date() &&
                                businessRules.billing.billing_mode === 'subscription';

          if (isExpiredStatus || isExpiredDate) {
            navigate('/acesso-expirado');
          }
        }
      } catch (err) {
        console.warn('Erro ao carregar perfil do usuário:', err);
      }
    }

    fetchProfile();
  }, [userSession, navigate]);

  // Load liked/saved from Supabase if logged in
  useEffect(() => {
    async function loadFavorites() {
      if (!userSession) return;

      try {
        const [likesRes, savesRes] = await Promise.all([
          supabase.from('avatar_likes').select('avatar_id').eq('user_id', userSession.id),
          supabase.from('avatar_saves').select('avatar_id').eq('user_id', userSession.id),
        ]);

        if (likesRes.data) {
          setLikedIds(new Set(likesRes.data.map((r: any) => getRepresentativeId(r.avatar_id))));
        }
        if (savesRes.data) {
          setSavedIds(new Set(savesRes.data.map((r: any) => getRepresentativeId(r.avatar_id))));
        }
      } catch (err) {
        console.warn('Erro ao carregar favoritos:', err);
      }
    }

    loadFavorites();
  }, [userSession]);

  // Toggle like
  const handleLikeToggle = useCallback(async (avatarId: string, currentState: boolean) => {
    const repId = getRepresentativeId(avatarId);
    if (!userSession) {
      // Local toggle if not logged in
      setLikedIds(prev => {
        const next = new Set(prev);
        if (currentState) next.delete(repId);
        else next.add(repId);
        return next;
      });
      return;
    }

    // Optimistic update
    setLikedIds(prev => {
      const next = new Set(prev);
      if (currentState) next.delete(repId);
      else next.add(repId);
      return next;
    });

    try {
      if (currentState) {
        await supabase.from('avatar_likes').delete()
          .eq('user_id', userSession.id)
          .eq('avatar_id', repId);
      } else {
        await supabase.from('avatar_likes').insert({
          user_id: userSession.id,
          avatar_id: repId,
        });
      }
    } catch (err) {
      // Revert on error
      console.warn('Erro ao atualizar curtida:', err);
      setLikedIds(prev => {
        const next = new Set(prev);
        if (currentState) next.add(repId);
        else next.delete(repId);
        return next;
      });
    }
  }, [userSession]);

  // Toggle save
  const handleSaveToggle = useCallback(async (avatarId: string, currentState: boolean) => {
    const repId = getRepresentativeId(avatarId);
    if (!userSession) {
      setSavedIds(prev => {
        const next = new Set(prev);
        if (currentState) next.delete(repId);
        else next.add(repId);
        return next;
      });
      return;
    }

    // Optimistic update
    setSavedIds(prev => {
      const next = new Set(prev);
      if (currentState) next.delete(repId);
      else next.add(repId);
      return next;
    });

    try {
      if (currentState) {
        await supabase.from('avatar_saves').delete()
          .eq('user_id', userSession.id)
          .eq('avatar_id', repId);
      } else {
        await supabase.from('avatar_saves').insert({
          user_id: userSession.id,
          avatar_id: repId,
        });
      }
    } catch (err) {
      console.warn('Erro ao atualizar salvamento:', err);
      setSavedIds(prev => {
        const next = new Set(prev);
        if (currentState) next.add(repId);
        else next.delete(repId);
        return next;
      });
    }
  }, [userSession]);

  // Compute if user is Premium
  const isPremiumUser = (() => {
    if (!profile) return false;
    const status = profile.status || 'Gratuito';
    if (status !== 'Premium') return false;

    if (businessRules.billing.billing_mode === 'lifetime') {
      return true;
    } else {
      if (!profile.access_expires_at) return false;
      return new Date(profile.access_expires_at) > new Date();
    }
  })();

  // Fetch Avatars from Supabase
  useEffect(() => {
    async function fetchAvatars() {
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('avatars')
          .select('*')
          .order('avatar_id', { ascending: true });

        if (error) throw error;
        if (!data || data.length === 0) {
          throw new Error('Nenhum avatar retornado do banco de dados.');
        }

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
            created_at: item.created_at, // ← important for "new" badge
          };
        });

        // Tenta obter Signed URLs em lote do Storage privado
        try {
          const paths = data.map((item: any) => item.media_path);
          const { data: signedData, error: signedError } = await supabase.storage
            .from('avatars-media')
            .createSignedUrls(paths, 3600);

          if (!signedError && signedData) {
            const signedMap = new Map(signedData.map(s => [s.path, s.signedUrl]));
            mapped.forEach(item => {
              let url = signedMap.get(item.media_path);
              if (url) {
                if (false && !isPremiumUser && !item.is_free) {
                  url = `${url}&width=${businessRules.security.preview_resize_width_px || 15}`;
                }
                item.caminho_relativo = url;
              }
            });
          }
        } catch (signedErr) {
          console.warn('Erro ao gerar Signed URLs:', signedErr);
        }

        setAllAvatars(mapped);
      } catch (err) {
        console.error('Falha ao obter dados do Supabase. Usando fallback:', err);
        setIsFallback(true);
        setAllAvatars(avatarsData as any[]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchAvatars();
  }, [isPremiumUser]);

  // Stable shuffled list with 60% new and 40% old avatars for "Todos os Estilos"
  const shuffledAllAvatars = useMemo(() => {
    if (allAvatars.length === 0) return [];

    const isNewAvatar = (avatar: any) => {
      if (!avatar.created_at) return false;
      const createdAt = new Date(avatar.created_at);
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      return createdAt >= sevenDaysAgo;
    };

    const newPool = allAvatars.filter(isNewAvatar);
    const oldPool = allAvatars.filter(a => !isNewAvatar(a));

    // Seeded/deterministic hash function to ensure stable shuffle
    const hashCode = (str: string) => {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      return hash;
    };

    // Stable sort by hash value
    const shuffledNew = [...newPool].sort((a, b) => hashCode(a.id) - hashCode(b.id));
    const shuffledOld = [...oldPool].sort((a, b) => hashCode(a.id) - hashCode(b.id));

    const merged: any[] = [];
    let newIdx = 0;
    let oldIdx = 0;

    // Mix 60% new and 40% old
    while (newIdx < shuffledNew.length || oldIdx < shuffledOld.length) {
      if (newIdx < shuffledNew.length && oldIdx < shuffledOld.length) {
        // Take 6 new, then 4 old
        for (let i = 0; i < 6 && newIdx < shuffledNew.length; i++) {
          merged.push(shuffledNew[newIdx++]);
        }
        for (let i = 0; i < 4 && oldIdx < shuffledOld.length; i++) {
          merged.push(shuffledOld[oldIdx++]);
        }
      } else if (newIdx < shuffledNew.length) {
        merged.push(shuffledNew[newIdx++]);
      } else {
        merged.push(shuffledOld[oldIdx++]);
      }
    }

    return merged;
  }, [allAvatars]);

  const matchesScenario = (avatar: any, scenario: string) => {
    if (!scenario || scenario === 'Todos') return true;
    
    const textToSearch = (
      (avatar.prompt_descritivo || '') + ' ' + 
      (avatar.prompt_video || '')
    ).toLowerCase();

    const hasWord = (words: string[]) => {
      return words.some(w => {
        const regex = new RegExp('\\b' + w.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\b', 'i');
        return regex.test(textToSearch);
      });
    };
    
    if (scenario === 'Carro') {
      return hasWord(["car", "vehicle", "driving", "automobile", "automobil", "windshield", "steering", "tesla", "suv", "sedan", "dashboard"]);
    }
    if (scenario === 'Casa / Apartamento') {
      return hasWord(["home", "house", "apartment", "sofa", "couch", "living room", "livingroom", "bedroom", "kitchen", "residential", "flat", "residence"]);
    }
    if (scenario === 'Quarto') {
      return hasWord(["bedroom", "bed", "pillow", "wardrobe", "drawer"]);
    }
    if (scenario === 'Cozinha') {
      return hasWord(["kitchen", "cooking", "fridge", "stove", "countertop", "refrigerator"]);
    }
    if (scenario === 'Restaurante / Café') {
      return hasWord(["restaurant", "cafe", "coffee shop", "bistro", "dining", "patio cafe", "pergola", "dinner table", "lunch", "flower cafe", "coffeehouse"]);
    }
    if (scenario === 'Segurando Produto') {
      // Exclude "not holding", "without holding"
      if (textToSearch.includes("not holding") || textToSearch.includes("without holding")) {
        return false;
      }
      
      const productKws = [
        "product", "bottle", "tube", "box", "cream", "serum", "container", "shampoo", 
        "cosmetic", "supplement", "capsule", "pill", "lipstick", "packaging", "can",
        "jar", "lotion", "soap", "moisturizer", "perfume", "spray", "toothpaste",
        "makeup", "mascara", "foundation", "eyeliner", "palette", "brush", "oil", "vitamin"
      ];
      
      // Match holding followed by product word within 5 words
      const pattern = new RegExp('\\b(holding|holds|hold|gripping|carrying)\\b\\s+(?:[\\w-]+\\s+){0,5}\\b(' + productKws.join('|') + ')\\b', 'i');
      const match = pattern.exec(textToSearch);
      if (!match) return false;
      
      // Filter out false positives like holding a mug/phone/microphone where "cream/makeup" is also mentioned in the context
      const matchStart = textToSearch.indexOf(match[0]);
      const contextStart = Math.max(0, matchStart - 30);
      const contextEnd = Math.min(textToSearch.length, matchStart + match[0].length + 90);
      const context = textToSearch.substring(contextStart, contextEnd);
      
      if (["phone", "smartphone", "mug", "coffee", "glass of water", "microphone", "hands clasped"].some(fp => context.includes(fp))) {
        if (!["skincare", "serum", "supplement", "vitamin", "cosmetic", "lotion"].some(sp => context.includes(sp))) {
          return false;
        }
      }
      
      return true;
    }
    if (scenario === 'Academia') {
      return hasWord(["gym", "workout", "fitness", "yoga", "treadmill", "dumbbell", "barbell", "dumbell"]);
    }
    if (scenario === 'Ao ar livre') {
      return hasWord(["outdoor", "outdoors", "street", "park", "nature", "outside", "garden", "pool", "yard", "sidewalk", "forest", "beach", "terrace", "balcony", "patio"]);
    }
    if (scenario === 'Caminhando') {
      return hasWord(["walking", "walk", "strolling"]);
    }
    if (scenario === 'Estúdio profissional') {
      return hasWord(["studio", "professional lighting", "broadcast", "interview setting", "backdrop", "green screen", "stage", "newsroom"]);
    }
    if (scenario === 'Banheiro / Espelho') {
      return hasWord(["bathroom", "mirror", "sink", "shower", "bathtub", "bath"]);
    }
    if (scenario === 'Escritório / Trabalho') {
      return hasWord(["office", "desk", "workspace", "computer", "laptop", "bookshelf", "workplace", "corporate", "office chair", "meeting room"]);
    }
    
    return true;
  };

  // Filter logic
  const baseAvatars = (!filters.estilo || filters.estilo === 'Todos') ? shuffledAllAvatars : allAvatars;
  let filteredAvatars = baseAvatars.filter(avatar => {
    // Omit secondary variant avatars from the main catalog list
    if (HIDDEN_VARIANTS.has(avatar.id)) return false;

    // Filter by Liked list
    if (apenasCurtidos && !likedIds.has(avatar.id)) return false;

    // Filter by Saved list
    if (apenasSalvos && !savedIds.has(avatar.id)) return false;

    // 1. Filtro de Novos (últimos 7 dias)
    if (filters.apenas_novos) {
      if (!avatar.created_at) return false;
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      if (new Date(avatar.created_at) < sevenDaysAgo) return false;
    }

    // 2. Estilo (ignorado quando apenas_novos ativo)
    if (!filters.apenas_novos && filters.estilo && filters.estilo !== 'Todos') {
      if (avatar.estilo !== filters.estilo) return false;
    }
    
    // 3. Gênero
    if (filters.genero && filters.genero !== 'Todos') {
      if (avatar.genero !== filters.genero) return false;
    }
    
    // 4. Faixa Etária
    if (filters.faixa_etaria && filters.faixa_etaria !== 'Todos') {
      if (avatar.faixa_etaria !== filters.faixa_etaria) return false;
    }
    
    // 5. Nicho
    if (filters.nicho && filters.nicho !== 'Todos') {
      const nichosArray: string[] = avatar.nichos || [];
      const hasNiche = nichosArray.some((n: string) => n.toLowerCase() === filters.nicho.toLowerCase());
      if (!hasNiche) return false;
    }
    
    // 6. Cenário
    if (filters.cenario && filters.cenario !== 'Todos') {
      if (!matchesScenario(avatar, filters.cenario)) return false;
    }
    
    // 7. Busca por texto (pesquisa no grupo todo para abranger palavras-chave de variantes)
    if (filters.search) {
      let searchIds = [avatar.id];
      const group = AVATAR_GROUPS.find(g => g.includes(avatar.id));
      if (group) {
        searchIds = group;
      }
      
      const groupAvatars = allAvatars.filter(a => searchIds.includes(a.id));
      const textToSearch = groupAvatars.map(a => (
        (a.nome_avatar || '') + ' ' +
        (a.estilo || '') + ' ' +
        (a.genero || '') + ' ' +
        ((a.nichos || []).join(' ')) + ' ' +
        (a.prompt_descritivo || '') + ' ' +
        (a.prompt_video || '') + ' ' +
        (a.fala_video || '')
      ).toLowerCase()).join(' ');
      
      const searchTerms = filters.search.toLowerCase().split(/\s+/).filter(Boolean);
      const matchesSearch = searchTerms.every(term => textToSearch.includes(term));
      if (!matchesSearch) return false;
    }
    
    return true;
  });

  // Sort: "Novos" filtro mostra por data desc
  if (filters.apenas_novos) {
    filteredAvatars = [...filteredAvatars].sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }

  const displayedAvatars = filteredAvatars.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAvatars.length;

  // Build mini avatar lists for sidebar (only from allAvatars that match liked/saved)
  const likedAvatars = allAvatars.filter(a => likedIds.has(a.id));
  const savedAvatars = allAvatars.filter(a => savedIds.has(a.id));

  // Open avatar modal by ID (used by sidebar click)
  const handleOpenAvatarById = (avatarId: string) => {
    const found = allAvatars.find(a => a.id === avatarId);
    if (found) setSelectedAvatar(found);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      {/* Hero headline */}
      <header className="pt-12 sm:pt-16 pb-8 sm:pb-10 px-4 sm:px-6 relative">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center gap-3.5">
          <h1 className="font-title text-3xl sm:text-4xl md:text-[48px] text-foreground tracking-tight leading-[1.1]">
            Escolha o rosto <span className="italic text-accent">perfeito</span> para sua oferta
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] sm:text-[17px] text-text-secondary font-medium leading-relaxed">
            Explore a maior biblioteca de avatares IA super realistas e validados do Brasil.<br className="hidden sm:block"/>
            Basta copiar, colar e gerar na sua IA favorita.
          </p>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-24 flex-grow flex flex-col gap-4 sm:gap-6">
        {/* Filtros horizontais */}
        <section className="border-b border-border-light pb-3">
          <HorizontalFilters filters={filters} setFilters={setFilters} />
        </section>

        {/* Contador de resultados */}
        <div className="flex items-center justify-between px-1">
          <p className="text-[13px] font-semibold text-text-muted">
            {isLoading ? (
              <span>Carregando catálogo...</span>
            ) : (
              <>
                {filters.apenas_novos
                  ? `${filteredAvatars.length} novo${filteredAvatars.length !== 1 ? 's' : ''} avatar${filteredAvatars.length !== 1 ? 'es' : ''} (últimos 7 dias)`
                  : `${filteredAvatars.length} avatar${filteredAvatars.length !== 1 ? 'es' : ''} encontrado${filteredAvatars.length !== 1 ? 's' : ''}`
                }
                {isFallback && (
                  <span className="ml-2 text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[10px]">
                    Modo Offline
                  </span>
                )}
              </>
            )}
          </p>
        </div>

        {/* Layout: Sidebar + Grid */}
        <div className="flex gap-6">
          {/* Sidebar de Favoritos (desktop only) */}
          <FavoriteSidebar
            likedCount={likedIds.size}
            savedCount={savedIds.size}
            apenasCurtidos={apenasCurtidos}
            apenasSalvos={apenasSalvos}
            onToggleApenasCurtidos={() => {
              setApenasCurtidos(prev => !prev);
              setApenasSalvos(false);
            }}
            onToggleApenasSalvos={() => {
              setApenasSalvos(prev => !prev);
              setApenasCurtidos(false);
            }}
            onResetFilters={() => {
              setApenasCurtidos(false);
              setApenasSalvos(false);
            }}
          />

          {/* Grid de avatares */}
          <section className="flex-1 min-w-0">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-x-6 sm:gap-y-8">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="saas-card flex flex-col p-3 gap-3 bg-white animate-pulse">
                    <div className="aspect-[4/5] w-full bg-zinc-200 rounded-[16px]"></div>
                    <div className="flex flex-col gap-2 px-1 mt-1">
                      <div className="h-4 bg-zinc-200 rounded w-2/3"></div>
                      <div className="h-3 bg-zinc-200 rounded w-1/2"></div>
                    </div>
                    <div className="flex flex-col gap-2 mt-auto">
                      <div className="h-9 bg-zinc-200 rounded-full w-full"></div>
                      <div className="h-9 bg-zinc-200 rounded-full w-full"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredAvatars.length === 0 ? (
              <div className="saas-card p-16 flex flex-col items-center text-center gap-4 border-dashed border-2 bg-transparent">
                <ShieldAlert className="h-10 w-10 text-text-muted" />
                <h3 className="font-sans font-bold text-xl text-foreground">
                  {filters.apenas_novos
                    ? 'Nenhum avatar novo nos últimos 7 dias'
                    : 'Nenhum avatar encontrado'
                  }
                </h3>
                <p className="text-text-secondary text-sm">
                  {filters.apenas_novos
                    ? 'Novos avatares são adicionados toda semana. Volte em breve!'
                    : 'Tente outro filtro ou volte para "Todos".'
                  }
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-x-6 sm:gap-y-8">
                {displayedAvatars.map((avatar: any, idx: number) => (
                  <AvatarCard 
                    key={avatar.id || idx} 
                    avatar={avatar} 
                    isPremiumUser={isPremiumUser}
                    onOpenDetails={setSelectedAvatar}
                    isLiked={likedIds.has(avatar.id)}
                    isSaved={savedIds.has(avatar.id)}
                    onLikeToggle={handleLikeToggle}
                    onSaveToggle={handleSaveToggle}
                  />
                ))}
              </div>
            )}

            {!isLoading && hasMore && (
              <div className="flex justify-center mt-12 sm:mt-16">
                <button 
                  onClick={() => setVisibleCount(prev => prev + 30)} 
                  className="bg-zinc-950 text-white font-bold px-8 py-3 rounded-full text-[15px] border border-zinc-900 shadow-md hover:bg-zinc-900/50 hover:backdrop-blur-md hover:border-zinc-700/50 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-lg transition-all duration-300 active:translate-y-0 active:scale-95"
                >
                  Ver mais avatares ({filteredAvatars.length - visibleCount} restantes)
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      <AvatarDetailsModal 
        avatar={selectedAvatar} 
        isPremiumUser={isPremiumUser}
        onClose={() => setSelectedAvatar(null)} 
        allAvatars={allAvatars}
      />
    </div>
  );
}
