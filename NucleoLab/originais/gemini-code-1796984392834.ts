// src/components/simulators/RadioactivityAndPlantSimulator.tsx
import React, { useMemo, useState } from 'react';
import { ShieldAlert, Factory, Activity } from 'lucide-react';
import { calculatePowerPlant, calculateRadioactiveDecay } from '../../physics/nuclearCalculators';

const PLANT_COMPONENTS = [
  {
    id: 'reator',
    name: '1. Vaso do Reator e Combustível (UO₂)',
    stage: 'Energia Nuclear → Térmica',
    detail: 'Ocorre a fissão controlada do ²³⁵U em pastilhas de dióxido de urânio, aquecendo a água pressurizada do circuito primário (~320 °C sem ferver).',
  },
  {
    id: 'gerador-vapor',
    name: '2. Gerador de Vapor (Trocador de Calor)',
    stage: 'Transferência Térmica',
    detail: 'Separa fisicamente o circuito primário (radioativo/fechado) do circuito secundário. A água secundária ferve e vira vapor sob alta pressão.',
  },
  {
    id: 'turbina-gerador',
    name: '3. Turbina a Vapor e Gerador Elétrico',
    stage: 'Térmica → Mecânica → Elétrica',
    detail: 'O vapor gira as pás da turbina (energia mecânica), acoplada ao gerador eletromagnético que produz corrente alternada.',
  },
  {
    id: 'condensador',
    name: '4. Condensador (Circuito Terciário)',
    stage: 'Resfriamento e Ciclo Fechado',
    detail: 'Água externa (ex.: água do mar em Angra) resfria o vapor após a turbina, devolvendo-o ao estado líquido para reiniciar o ciclo secundário.',
  },
  {
    id: 'distribuicao',
    name: '5. Subestação, Rede Elétrica e Residências',
    stage: 'Distribuição de Eletricidade',
    detail: 'Transformadores elevam a tensão para transmissão de longa distância até subestações urbanas e residências consumidoras.',
  },
];

const SHIELDING_MATRIX: Record<'alpha' | 'beta' | 'gamma', { paper: string; aluminum: string; lead: string }> = {
  alpha: {
    paper: 'Bloqueada (núcleo de ⁴He tem alta carga e baixa penetração).',
    aluminum: 'Bloqueada completamente.',
    lead: 'Bloqueada completamente.',
  },
  beta: {
    paper: 'Atravessa a folha de papel.',
    aluminum: 'Bloqueada por alguns milímetros de alumínio.',
    lead: 'Bloqueada.',
  },
  gamma: {
    paper: 'Atravessa sem atenuação relevante.',
    aluminum: 'Atravessa quase integralmente.',
    lead: 'Atenuada exponencialmente por camadas espessas de chumbo ou concreto denso.',
  },
};

export const RadioactivityAndPlantSimulator: React.FC = () => {
  // Estado Radioatividade
  const [halfLifeHours, setHalfLifeHours] = useState<number>(6); // Ex.: Tecnécio-99m (~6h)
  const [elapsedHours, setElapsedHours] = useState<number>(12);
  const [radiationType, setRadiationType] = useState<'alpha' | 'beta' | 'gamma'>('alpha');

  // Estado Usina Nuclear
  const [selectedStage, setSelectedStage] = useState<string>(PLANT_COMPONENTS[0].id);
  const [electricalPowerMW, setElectricalPowerMW] = useState<number>(1350);
  const [efficiencyPercent, setEfficiencyPercent] = useState<number>(33);
  const [hours, setHours] = useState<number>(720); // 1 mês
  const [lossPercent, setLossPercent] = useState<number>(7);
  const [householdKWh, setHouseholdKWh] = useState<number>(160);
  const [perCapitaKWh, setPerCapitaKWh] = useState<number>(55);

  const decay = useMemo(
    () => calculateRadioactiveDecay(1_000_000, halfLifeHours * 3600, elapsedHours * 3600),
    [halfLifeHours, elapsedHours]
  );

  const plant = useMemo(
    () =>
      calculatePowerPlant({
        electricalPowerMW,
        conversionEfficiency: efficiencyPercent / 100,
        operatingHours: hours,
        transmissionLossPercent: lossPercent,
        avgMonthlyHouseholdKWh: householdKWh,
        avgMonthlyPerCapitaKWh: perCapitaKWh,
      }),
    [electricalPowerMW, efficiencyPercent, hours, lossPercent, householdKWh, perCapitaKWh]
  );

  const activeStage = PLANT_COMPONENTS.find((c) => c.id === selectedStage) ?? PLANT_COMPONENTS[0];

  return (
    <div className="space-y-8">
      {/* MÓDULO DE RADIOATIVIDADE E MEIA-VIDA */}
      <section
        aria-labelledby="rad-sim-title"
        className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-5"
      >
        <header className="border-b border-cyan-400/20 pb-4">
          <span className="inline-block rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            Simulador 03 • Radioatividade, Meia-Vida e Proteção Radiológica
          </span>
          <h2 id="rad-sim-title" className="mt-2 text-2xl font-bold text-white">
            Decaimento Exponencial N(t) = N₀ · (1/2)^(t / T½) e Blindagem
          </h2>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-cyan-400/20 bg-[#132d54] p-4">
            <label htmlFor="halflife-slider" className="flex justify-between text-sm font-semibold">
              <span>Meia-vida (T½) — Ex.: ⁹⁹ᵐTc = 6 h</span>
              <span className="text-cyan-300">{halfLifeHours} h</span>
            </label>
            <input
              id="halflife-slider"
              type="range"
              min={1}
              max={24}
              value={halfLifeHours}
              onChange={(e) => setHalfLifeHours(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />

            <label htmlFor="elapsed-slider" className="mt-4 flex justify-between text-sm font-semibold">
              <span>Tempo decorrido (t)</span>
              <span className="text-orange-300">
                {elapsedHours} h ({(elapsedHours / halfLifeHours).toFixed(1)} meias-vidas)
              </span>
            </label>
            <input
              id="elapsed-slider"
              type="range"
              min={0}
              max={72}
              value={elapsedHours}
              onChange={(e) => setElapsedHours(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>

          <div className="rounded-xl border border-cyan-400/20 bg-[#071326] p-4 space-y-2 text-sm">
            <div className="flex items-center gap-2 font-bold text-cyan-300">
              <Activity className="h-4 w-4 text-orange-400" aria-hidden="true" />
              Resultados para N₀ = 1.000.000 núcleos
            </div>
            <p>
              Núcleos remanescentes N(t): <strong>{Math.round(decay.remainingNuclei).toLocaleString('pt-BR')}</strong> ({((decay.remainingNuclei / 1_000_000) * 100).toFixed(1)}%)
            </p>
            <p>
              Atividade radioativa A(t) = λ·N(t): <strong>{decay.activityBq.toFixed(2)} Bq</strong> (desintegrações/segundo)
            </p>
            <p className="text-xs text-slate-300 pt-1">
              <strong>Distinção de unidades:</strong> <strong>Becquerel (Bq)</strong> mede a taxa de decaimento da fonte (1 Bq = 1 decaimento/s); <strong>Gray (Gy)</strong> mede a energia ionizante absorvida por unidade de massa (1 Gy = 1 J/kg).
            </p>
          </div>
        </div>

        {/* Barreiras de Proteção Radiológica */}
        <div className="rounded-xl border border-cyan-400/20 bg-[#132d54] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-orange-400" aria-hidden="true" />
              Interação com Barreiras (Distância, Tempo e Blindagem)
            </span>
            <div className="flex gap-2" role="group" aria-label="Tipo de radiação">
              {(['alpha', 'beta', 'gamma'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={radiationType === type}
                  onClick={() => setRadiationType(type)}
                  className={`nl-btn-min rounded-lg px-3 py-1.5 text-xs font-bold border ${
                    radiationType === type
                      ? 'bg-orange-500 text-slate-950 border-orange-300'
                      : 'bg-[#071326] text-slate-100 border-slate-500/40'
                  }`}
                >
                  {type === 'alpha' ? 'Alfa (α)' : type === 'beta' ? 'Beta (β)' : 'Gama (γ)'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[#071326] p-3 border border-cyan-400/20">
              <strong className="text-cyan-300 block mb-1">Folha de Papel</strong>
              {SHIELDING_MATRIX[radiationType].paper}
            </div>
            <div className="rounded-lg bg-[#071326] p-3 border border-cyan-400/20">
              <strong className="text-cyan-300 block mb-1">Placa de Alumínio (3 mm)</strong>
              {SHIELDING_MATRIX[radiationType].aluminum}
            </div>
            <div className="rounded-lg bg-[#071326] p-3 border border-cyan-400/20">
              <strong className="text-cyan-300 block mb-1">Bloco de Chumbo / Concreto</strong>
              {SHIELDING_MATRIX[radiationType].lead}
            </div>
          </div>
        </div>
      </section>

      {/* USINA NUCLEAR VIRTUAL E BALANÇO ELÉTRICO */}
      <section
        aria-labelledby="plant-sim-title"
        className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
      >
        <header className="border-b border-cyan-400/20 pb-4">
          <span className="inline-block rounded-full bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-300 border border-orange-400/30">
            Simulador 04 • Usina Nuclear Virtual (PWR) e Distribuição
          </span>
          <h2 id="plant-sim-title" className="mt-2 text-2xl font-bold text-white flex items-center gap-2">
            <Factory className="h-6 w-6 text-cyan-300" aria-hidden="true" />
            Transformação Energética e Atendimento Residencial
          </h2>
        </header>

        {/* Sequência Clicável dos Circuitos da Usina */}
        <div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Etapas da usina nuclear">
            {PLANT_COMPONENTS.map((comp) => (
              <button
                key={comp.id}
                type="button"
                role="tab"
                aria-selected={selectedStage === comp.id}
                onClick={() => setSelectedStage(comp.id)}
                className={`nl-btn-min rounded-xl px-3.5 py-2 text-xs font-bold border text-left ${
                  selectedStage === comp.id
                    ? 'bg-blue-600 border-cyan-300 text-white'
                    : 'bg-[#132d54] border-slate-500/40 text-slate-200 hover:border-cyan-300'
                }`}
              >
                {comp.name}
              </button>
            ))}
          </div>

          <div role="tabpanel" className="mt-3 rounded-xl border border-cyan-400/25 bg-[#071326] p-4">
            <span className="text-xs font-bold text-orange-300">{activeStage.stage}</span>
            <h3 className="text-base font-bold text-white mt-0.5">{activeStage.name}</h3>
            <p className="mt-1 text-sm text-slate-200">{activeStage.detail}</p>
          </div>
        </div>

        {/* Painel de Parâmetros */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Potência elétrica líquida (MW)</span>
            <input
              type="number"
              min={100}
              max={3000}
              value={electricalPowerMW}
              onChange={(e) => setElectricalPowerMW(Math.max(100, Number(e.target.value)))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>

          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Eficiência de conversão (%)</span>
            <input
              type="number"
              min={20}
              max={50}
              value={efficiencyPercent}
              onChange={(e) => setEfficiencyPercent(Math.max(20, Math.min(50, Number(e.target.value))))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>

          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Tempo de funcionamento (horas)</span>
            <input
              type="number"
              min={1}
              max={8760}
              value={hours}
              onChange={(e) => setHours(Math.max(1, Number(e.target.value)))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>

          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Perdas na transmissão (%)</span>
            <input
              type="number"
              min={0}
              max={30}
              value={lossPercent}
              onChange={(e) => setLossPercent(Math.max(0, Math.min(30, Number(e.target.value))))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>

          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Consumo médio residencial (kWh/mês)</span>
            <input
              type="number"
              min={50}
              max={1000}
              value={householdKWh}
              onChange={(e) => setHouseholdKWh(Math.max(50, Number(e.target.value)))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>

          <label className="rounded-xl bg-[#132d54] p-4 border border-cyan-400/20">
            <span className="block font-semibold">Consumo médio por pessoa (kWh/mês)</span>
            <input
              type="number"
              min={20}
              max={500}
              value={perCapitaKWh}
              onChange={(e) => setPerCapitaKWh(Math.max(20, Number(e.target.value)))}
              className="mt-2 w-full rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
            />
          </label>
        </div>

        {/* Resultados Calculados */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-cyan-400/25 bg-[#071326] p-4">
            <span className="text-xs text-slate-300">Energia Elétrica Produzida</span>
            <strong className="mt-1 block text-lg text-white">
              {plant.grossElectricalEnergyKWh.toLocaleString('pt-BR')} kWh
            </strong>
            <span className="text-xs text-slate-400">
              Potência térmica: {plant.thermalPowerMW.toFixed(0)} MWt
            </span>
          </div>

          <div className="rounded-xl border border-cyan-400/25 bg-[#071326] p-4">
            <span className="text-xs text-slate-300">Disponibilizada p/ Distribuição</span>
            <strong className="mt-1 block text-lg text-cyan-300">
              {plant.distributedEnergyKWh.toLocaleString('pt-BR')} kWh
            </strong>
            <span className="text-xs text-rose-300">
              Perdas na rede: {plant.transmissionLossKWh.toLocaleString('pt-BR')} kWh
            </span>
          </div>

          <div className="rounded-xl border border-emerald-400/30 bg-[#071326] p-4">
            <span className="text-xs text-slate-300">Residências Atendidas (est.)</span>
            <strong className="mt-1 block text-xl text-emerald-300">
              {plant.estimatedHouseholdsServed.toLocaleString('pt-BR')}
            </strong>
            <span className="text-xs text-slate-400">No período de {hours} h</span>
          </div>

          <div className="rounded-xl border border-orange-400/30 bg-[#071326] p-4">
            <span className="text-xs text-slate-300">Pessoas Beneficiadas (est.)</span>
            <strong className="mt-1 block text-xl text-orange-300">
              {plant.estimatedPeopleServed.toLocaleString('pt-BR')}
            </strong>
            <span className="text-xs text-slate-400">Base: {perCapitaKWh} kWh/mês/pessoa</span>
          </div>
        </div>

        <p className="text-xs text-slate-300">
          <strong>Fórmulas e hipóteses:</strong> $E_{\text{elétrica}} = P_{\text{elétrica}} \times 1000 \times \Delta t$ (em kWh); $P_{\text{térmica}} = P_{\text{elétrica}} / \eta$; $E_{\text{distribuída}} = E_{\text{elétrica}} \times (1 - f_{\text{perdas}})$. Considera fator de capacidade constante de 100% durante $\Delta t$ e mês padrão de 720 horas (30 dias).
        </p>
      </section>
    </div>
  );
};