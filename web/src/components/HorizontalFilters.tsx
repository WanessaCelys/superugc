import { useState, useEffect, useRef } from 'react';
import { 
  LayoutGrid, Tv, Mic, Camera, Video, Heart, ShoppingBag, 
  Brain, Sparkles, Scissors, Shirt, Home as HomeIcon, Users, User, 
  ChevronDown, Search, X, Calendar, Flame, Eye, Dumbbell, MapPin, Footprints, Briefcase, Award, Zap,
  Utensils, MessageSquare
} from 'lucide-react';


export interface Filters {
  search: string;
  estilo: string;
  genero: string;
  faixa_etaria: string;
  nicho: string;
  cenario: string;
  apenas_novos: boolean;
}

interface HorizontalFiltersProps {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
}

interface DropdownProps {
  label: string;
  value: string;
  options: { value: string; label: string; icon?: React.ComponentType<any> }[];
  onChange: (val: string) => void;
  icon?: React.ComponentType<any>;
}

function Dropdown({ label, value, options, onChange, icon: Icon }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className="relative inline-block text-left w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2 px-4 py-2.5 rounded-full border text-[13px] font-semibold transition-all bg-white hover:bg-black/5 ${
          value && value !== 'Todos'
            ? 'border-accent text-accent bg-accent/5'
            : 'border-border-light text-text-secondary'
        }`}
      >
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 stroke-[1.5]" />}
          <span className="truncate">
            {label}: {selectedOption.label}
          </span>
        </div>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-full sm:w-56 rounded-2xl bg-white border border-border-light shadow-lg z-50 py-1.5 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-100">
          <div className="max-h-60 overflow-y-auto hide-scrollbar">
            {options.map((opt) => {
              const OptIcon = opt.icon;
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-[13px] font-medium transition-colors hover:bg-black/5 ${
                    isSelected ? 'text-accent bg-accent/5 font-semibold' : 'text-foreground'
                  }`}
                >
                  {OptIcon && <OptIcon className="h-4 w-4 stroke-[1.5]" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HorizontalFilters({ filters, setFilters }: HorizontalFiltersProps) {

  // ===== ESTILOS =====
  const estilos = [
    { id: 'UGC', label: 'UGC', icon: Video },
    { id: 'Influencer', label: 'Influencer', icon: Camera },
    { id: 'Podcast', label: 'Podcast', icon: Mic },
    { id: 'Dual Quest', label: 'Dual Quest', icon: MessageSquare },
    { id: 'Programa de TV', label: 'Programa de TV', icon: Tv },
    { id: 'Entrevista', label: 'Entrevista', icon: Users },
    { id: 'Caseiro', label: 'Caseiro', icon: HomeIcon },
    { id: 'Expert/VSL', label: 'Expert/VSL', icon: Flame },
  ];

  // ===== GÊNEROS =====
  const generosOptions = [
    { value: '', label: 'Todos' },
    { value: 'Feminino', label: 'Feminino', icon: User },
    { value: 'Masculino', label: 'Masculino', icon: User },
    { value: 'Dupla', label: 'Duplas', icon: Users },
  ];

  // ===== FAIXAS ETÁRIAS =====
  const idadesOptions = [
    { value: '', label: 'Todas' },
    { value: 'Jovem', label: 'Jovem', icon: Calendar },
    { value: 'Meia idade', label: 'Meia idade', icon: Calendar },
    { value: 'Senior', label: 'Senior (60+)', icon: Calendar },
  ];

  // ===== NICHOS =====
  const nichosOptions = [
    { value: '', label: 'Todos' },
    { value: 'Beleza / skincare', label: 'Beleza / Skincare', icon: Sparkles },
    { value: 'Saúde', label: 'Saúde', icon: Heart },
    { value: 'Emagrecimento', label: 'Emagrecimento', icon: Flame },
    { value: 'nutraceuticos', label: 'Nutracêuticos', icon: ShoppingBag },
    { value: 'Cabelo', label: 'Cabelo', icon: Scissors },
    { value: 'Moda feminina', label: 'Moda Feminina', icon: Shirt },
    { value: 'Relacionamento', label: 'Relacionamento', icon: Heart },
    { value: 'IA / renda extra', label: 'IA / Renda Extra', icon: Brain },
    { value: 'Espiritualidade', label: 'Espiritualidade', icon: Sparkles },
    { value: 'Produtos de casa', label: 'Produtos de Casa', icon: HomeIcon },
    { value: 'Maternidade', label: 'Maternidade', icon: Users },
  ];

  // ===== CENÁRIOS =====
  const cenariosOptions = [
    { value: '', label: 'Todos' },
    { value: 'Carro', label: 'Carro', icon: MapPin },
    { value: 'Casa / Apartamento', label: 'Casa / Apartamento', icon: HomeIcon },
    { value: 'Quarto', label: 'Quarto', icon: HomeIcon },
    { value: 'Cozinha', label: 'Cozinha', icon: HomeIcon },
    { value: 'Restaurante / Café', label: 'Restaurante / Café', icon: Utensils },
    { value: 'Segurando Produto', label: 'Segurando Produto', icon: ShoppingBag },
    { value: 'Academia', label: 'Academia', icon: Dumbbell },
    { value: 'Ao ar livre', label: 'Ao ar livre', icon: MapPin },
    { value: 'Caminhando', label: 'Caminhando', icon: Footprints },
    { value: 'Estúdio profissional', label: 'Estúdio Profissional', icon: Briefcase },
    { value: 'Banheiro / Espelho', label: 'Banheiro / Espelho', icon: Eye },
    { value: 'Escritório / Trabalho', label: 'Escritório / Trabalho', icon: Briefcase },
  ];


  const handleSelectEstilo = (estilo: string) => {
    setFilters(prev => ({
      ...prev,
      estilo: prev.estilo === estilo ? '' : estilo
    }));
  };

  const handleClearAll = () => {
    setFilters({
      search: '',
      estilo: '',
      genero: '',
      faixa_etaria: '',
      nicho: '',
      cenario: '',
      apenas_novos: false,
    });
  };

  const hasActiveFilters = 
    filters.estilo !== '' || 
    filters.genero !== '' || 
    filters.faixa_etaria !== '' || 
    filters.nicho !== '' || 
    filters.cenario !== '' || 
    filters.search !== '' ||
    filters.apenas_novos === true;

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Linha 1: Pills de filtro (Novos + Estilo de vídeo) - Com quebra suave de linha para exibir todos */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        {/* Pill especial: Novos avatares */}
        <button
          onClick={() => setFilters(prev => ({ ...prev, apenas_novos: !prev.apenas_novos, estilo: '' }))}
          className={`filter-pill flex items-center gap-1.5 whitespace-nowrap ${
            filters.apenas_novos
              ? 'active border-amber-400 text-amber-600 bg-amber-50'
              : 'border-amber-200 text-amber-600 hover:bg-amber-50 hover:border-amber-400'
          }`}
        >
          <Zap className="h-3.5 w-3.5 stroke-[2.5]" />
          Novos
        </button>

        <div className="h-5 w-px bg-border-light mx-0.5 shrink-0 hidden sm:block" />

        <button
          onClick={() => setFilters(prev => ({ ...prev, estilo: '', apenas_novos: false }))}
          className={`filter-pill ${!filters.estilo && !filters.apenas_novos ? 'active' : ''}`}
        >
          <LayoutGrid className="h-4 w-4 stroke-[1.5]" />
          Todos Estilos
        </button>
        {estilos.map(cat => {
          const Icon = cat.icon;
          const isActive = filters.estilo === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => handleSelectEstilo(cat.id)}
              className={`filter-pill ${isActive ? 'active' : ''}`}
            >
              <Icon className="h-4 w-4 stroke-[1.5]" />
              {cat.label}
            </button>
          );
        })}
      </div>

      
      {/* Linha 2: Dropdowns customizados e Input de Busca */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-t border-border-light/60 pt-4">
        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Dropdown
            label="Gênero"
            value={filters.genero}
            options={generosOptions}
            onChange={(val) => setFilters(prev => ({ ...prev, genero: val }))}
            icon={User}
          />

          <Dropdown
            label="Idade"
            value={filters.faixa_etaria}
            options={idadesOptions}
            onChange={(val) => setFilters(prev => ({ ...prev, faixa_etaria: val }))}
            icon={Calendar}
          />

          <Dropdown
            label="Nicho"
            value={filters.nicho}
            options={nichosOptions}
            onChange={(val) => setFilters(prev => ({ ...prev, nicho: val }))}
            icon={ShoppingBag}
          />

          <Dropdown
            label="Cenário"
            value={filters.cenario}
            options={cenariosOptions}
            onChange={(val) => setFilters(prev => ({ ...prev, cenario: val }))}
            icon={MapPin}
          />

          {hasActiveFilters && (
            <button
              onClick={handleClearAll}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-red-200 text-[13px] font-semibold text-red-600 bg-red-50/50 hover:bg-red-50 hover:border-red-300 transition-all cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Limpar Filtros
            </button>
          )}
        </div>

        {/* Input de Busca Geral */}
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted stroke-[1.5]" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            placeholder="Buscar avatares..."
            className="w-full pl-11 pr-10 py-2.5 bg-white border border-border-light rounded-full text-[13px] font-semibold text-foreground placeholder-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all shadow-sm"
          />
          {filters.search && (
            <button
              onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground"
            >
              <X className="h-4 w-4 stroke-[1.5]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
