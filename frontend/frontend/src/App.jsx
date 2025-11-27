import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Play, RefreshCw, Settings, Zap, BarChart3, Shuffle } from 'lucide-react';

const ALGORITHMS = [
  { id: 'bubble', name: 'Bubble Sort', color: '#ef4444' },
  { id: 'selection', name: 'Selection Sort', color: '#f59e0b' },
  { id: 'insertion', name: 'Insertion Sort', color: '#eab308' },
  { id: 'merge', name: 'Merge Sort', color: '#22c55e' },
  { id: 'quick', name: 'Quick Sort', color: '#3b82f6' },
  { id: 'heap', name: 'Heap Sort', color: '#8b5cf6' },
  { id: 'radix', name: 'Radix Sort', color: '#ec4899' }
];

// Mock backend for demo purposes
const mockBackend = {
  tournaments: {},
  
  createTournament: function(algorithms, inputArray) {
    const tournamentId = 'tournament-' + Date.now();
    
    // Generate bracket
    let algos = [...algorithms];
    const rounds = [];
    
    while (algos.length > 1) {
      const roundMatches = [];
      for (let i = 0; i < algos.length; i += 2) {
        if (i + 1 < algos.length) {
          roundMatches.push({
            id: `match-${i}-${Date.now()}`,
            algo1: algos[i],
            algo2: algos[i + 1],
            winner: null
          });
        } else {
          // Bye - automatically advances
          roundMatches.push({
            id: `match-${i}-${Date.now()}`,
            algo1: algos[i],
            algo2: algos[i],
            winner: algos[i]
          });
        }
      }
      rounds.push({ matches: roundMatches });
      algos = algos.filter((_, idx) => idx % 2 === 0);
    }
    
    this.tournaments[tournamentId] = {
      id: tournamentId,
      algorithms,
      inputArray,
      rounds
    };
    
    return this.tournaments[tournamentId];
  },
  
  async simulateSort(algo, array, onStep) {
    const arr = [...array];
    let comparisons = 0;
    let swaps = 0;
    const startTime = Date.now();
    
    // Simulate sorting with delays
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        comparisons++;
        await onStep(arr, [j, j + 1], comparisons, swaps);
        
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++;
          await onStep(arr, [j, j + 1], comparisons, swaps);
        }
      }
    }
    
    const endTime = Date.now();
    return { time: endTime - startTime, comparisons, swaps };
  }
};

export default function SortingTournament() {
  const [selectedAlgos, setSelectedAlgos] = useState([]);
  const [tournament, setTournament] = useState(null);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [isRacing, setIsRacing] = useState(false);
  const [arraySize, setArraySize] = useState(15);
  const [inputArray, setInputArray] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [visualData, setVisualData] = useState({ algo1: [], algo2: [] });
  const [stats, setStats] = useState({ 
    algo1: { comparisons: 0, swaps: 0, time: 0 },
    algo2: { comparisons: 0, swaps: 0, time: 0 }
  });

  // Auto-generate random array on mount and when size changes
  useEffect(() => {
    generateNewArray();
  }, [arraySize]);

  const generateNewArray = () => {
    const newArray = Array.from(
      { length: arraySize }, 
      () => Math.floor(Math.random() * 100) + 1
    );
    setInputArray(newArray);
  };

  const toggleAlgo = (id) => {
    setSelectedAlgos(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const createTournament = () => {
    if (selectedAlgos.length < 2) {
      alert('Please select at least 2 algorithms');
      return;
    }

    if (inputArray.length === 0) {
      alert('Please generate an input array');
      return;
    }

    const newTournament = mockBackend.createTournament(selectedAlgos, inputArray);
    setTournament(newTournament);
    setCurrentMatch(newTournament.rounds[0].matches[0]);
    setVisualData({ 
      algo1: inputArray.map(v => ({ value: v, active: false })), 
      algo2: inputArray.map(v => ({ value: v, active: false }))
    });
  };

  const runMatch = async () => {
    if (!currentMatch || isRacing) return;
    setIsRacing(true);

    const array1 = [...inputArray];
    const array2 = [...inputArray];
    
    let finished1 = false;
    let finished2 = false;
    let result1 = null;
    let result2 = null;

    // Run both algorithms
    const runAlgo1 = mockBackend.simulateSort(
      currentMatch.algo1,
      array1,
      async (arr, activeIndices, comps, swaps) => {
        if (!finished1) {
          setVisualData(prev => ({
            ...prev,
            algo1: arr.map((v, i) => ({ 
              value: v, 
              active: activeIndices.includes(i) 
            }))
          }));
          setStats(prev => ({
            ...prev,
            algo1: { comparisons: comps, swaps, time: Date.now() }
          }));
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
    ).then(res => {
      result1 = res;
      finished1 = true;
      return res;
    });

    const runAlgo2 = mockBackend.simulateSort(
      currentMatch.algo2,
      array2,
      async (arr, activeIndices, comps, swaps) => {
        if (!finished2) {
          setVisualData(prev => ({
            ...prev,
            algo2: arr.map((v, i) => ({ 
              value: v, 
              active: activeIndices.includes(i) 
            }))
          }));
          setStats(prev => ({
            ...prev,
            algo2: { comparisons: comps, swaps, time: Date.now() }
          }));
          await new Promise(resolve => setTimeout(resolve, 50));
        }
      }
    ).then(res => {
      result2 = res;
      finished2 = true;
      return res;
    });

    const [res1, res2] = await Promise.all([runAlgo1, runAlgo2]);
    
    const winner = res1.time < res2.time ? currentMatch.algo1 : currentMatch.algo2;
    currentMatch.winner = winner;
    
    setIsRacing(false);
    
    setTimeout(() => {
      advanceMatch(winner);
    }, 1500);
  };

  const advanceMatch = (winner) => {
    const roundIdx = tournament.rounds.findIndex(r => 
      r.matches.some(m => m.id === currentMatch.id)
    );
    
    if (roundIdx < tournament.rounds.length - 1) {
      const nextRound = tournament.rounds[roundIdx + 1];
      if (nextRound.matches.length > 0) {
        const nextMatch = nextRound.matches.find(m => !m.winner);
        if (nextMatch) {
          setCurrentMatch(nextMatch);
          setVisualData({ 
            algo1: inputArray.map(v => ({ value: v, active: false })), 
            algo2: inputArray.map(v => ({ value: v, active: false }))
          });
          setStats({ 
            algo1: { comparisons: 0, swaps: 0, time: 0 },
            algo2: { comparisons: 0, swaps: 0, time: 0 }
          });
        }
      }
    } else {
      const winnerAlgo = ALGORITHMS.find(a => a.id === winner);
      alert(`🏆 CHAMPION: ${winnerAlgo?.name}!`);
      setCurrentMatch(null);
    }
  };

  const resetTournament = () => {
    setTournament(null);
    setCurrentMatch(null);
    setSelectedAlgos([]);
    setVisualData({ algo1: [], algo2: [] });
    setStats({ 
      algo1: { comparisons: 0, swaps: 0, time: 0 },
      algo2: { comparisons: 0, swaps: 0, time: 0 }
    });
    generateNewArray();
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <Trophy className="w-10 h-10 text-yellow-500" />
            <h1 className="text-3xl md:text-4xl font-bold">Sorting Algorithm Tournament</h1>
          </div>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-2xl"
          >
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>

        {!tournament ? (
          // Algorithm Selection Screen
          <div className="space-y-6">
            <div className={`p-6 rounded-xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Settings className="w-6 h-6" />
                Select Competitors ({selectedAlgos.length} selected)
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {ALGORITHMS.map(algo => (
                  <motion.div
                    key={algo.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleAlgo(algo.id)}
                    className={`p-4 rounded-lg cursor-pointer border-2 transition-all ${
                      selectedAlgos.includes(algo.id)
                        ? 'border-opacity-100 shadow-lg'
                        : 'border-opacity-30'
                    }`}
                    style={{ 
                      borderColor: algo.color,
                      backgroundColor: selectedAlgos.includes(algo.id) 
                        ? `${algo.color}20` 
                        : isDarkMode ? '#1f2937' : '#f9fafb'
                    }}
                  >
                    <div className="font-bold text-center text-sm">{algo.name}</div>
                    {selectedAlgos.includes(algo.id) && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-center mt-2 text-xl"
                      >
                        ✓
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            <div className={`p-6 rounded-xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
              <h2 className="text-2xl font-bold mb-4">Input Array Configuration</h2>
              <div className="space-y-4">
                <div>
                  <label className="block mb-2 font-semibold">Array Size: {arraySize} elements</label>
                  <input
                    type="range"
                    min="8"
                    max="25"
                    value={arraySize}
                    onChange={(e) => setArraySize(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
                
                <div className="flex gap-3">
                  <button
                    onClick={generateNewArray}
                    className="flex-1 py-3 bg-blue-600 rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <Shuffle className="w-5 h-5" />
                    Generate New Random Array
                  </button>
                </div>

                <div className={`p-4 rounded-lg ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <div className="text-sm font-semibold mb-2">Current Array:</div>
                  <div className="flex flex-wrap gap-2">
                    {inputArray.map((val, idx) => (
                      <span 
                        key={idx} 
                        className="px-2 py-1 bg-blue-500 rounded text-white text-sm font-mono"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={createTournament}
              disabled={selectedAlgos.length < 2}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-bold text-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              <Play className="w-6 h-6" />
              Start Tournament ({selectedAlgos.length} Algorithms)
            </button>
          </div>
        ) : (
          // Tournament View
          <div className="space-y-6">
            {/* Current Match Display */}
            {currentMatch && (
              <div className={`p-6 rounded-xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg`}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Current Match</h2>
                  {!isRacing && (
                    <button
                      onClick={runMatch}
                      className="px-6 py-3 bg-green-600 rounded-lg font-bold hover:bg-green-700 flex items-center gap-2"
                    >
                      <Zap className="w-5 h-5" />
                      Start Race!
                    </button>
                  )}
                  {isRacing && (
                    <div className="px-6 py-3 bg-yellow-600 rounded-lg font-bold flex items-center gap-2">
                      <span className="animate-pulse">⚡ Racing...</span>
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                  {[
                    { key: 'algo1', id: currentMatch.algo1 },
                    { key: 'algo2', id: currentMatch.algo2 }
                  ].map(({ key, id }) => {
                    const algo = ALGORITHMS.find(a => a.id === id);
                    return (
                      <div key={key} className="space-y-4">
                        <div 
                          className="text-center font-bold text-xl p-3 rounded-lg"
                          style={{ backgroundColor: `${algo.color}30`, color: algo.color }}
                        >
                          {algo.name}
                        </div>
                        
                        <VisualizationBars 
                          data={visualData[key]} 
                          color={algo.color}
                          isDarkMode={isDarkMode}
                        />
                        
                        <StatsPanel stats={stats[key]} isDarkMode={isDarkMode} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tournament Bracket */}
            <TournamentBracket 
              tournament={tournament} 
              currentMatch={currentMatch}
              isDarkMode={isDarkMode}
            />

            <button
              onClick={resetTournament}
              className="w-full py-3 bg-gray-700 rounded-lg hover:bg-gray-600 flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-5 h-5" />
              New Tournament
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function VisualizationBars({ data, color, isDarkMode }) {
  if (!data || data.length === 0) {
    return (
      <div className={`h-64 rounded-lg flex items-center justify-center ${
        isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
      }`}>
        <span className="text-gray-500">Ready to race...</span>
      </div>
    );
  }

  const maxVal = Math.max(...data.map(d => d.value || d));

  return (
    <div className={`h-64 rounded-lg p-4 flex items-end justify-center gap-1 ${
      isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
    }`}>
      {data.map((item, idx) => {
        const value = item.value !== undefined ? item.value : item;
        const height = (value / maxVal) * 100;
        const isActive = item.active || false;
        
        return (
          <motion.div
            key={idx}
            initial={{ height: 0 }}
            animate={{ height: `${height}%` }}
            transition={{ duration: 0.2 }}
            className="flex-1 rounded-t max-w-8"
            style={{ 
              backgroundColor: isActive ? '#fbbf24' : color,
              opacity: isActive ? 1 : 0.8,
              minWidth: '4px'
            }}
          />
        );
      })}
    </div>
  );
}

function StatsPanel({ stats, isDarkMode }) {
  return (
    <div className={`p-4 rounded-lg grid grid-cols-3 gap-4 ${
      isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
    }`}>
      <div className="text-center">
        <div className="text-2xl font-bold">{stats?.comparisons || 0}</div>
        <div className="text-xs opacity-70">Comparisons</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold">{stats?.swaps || 0}</div>
        <div className="text-xs opacity-70">Swaps</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold">{stats?.time || 0}ms</div>
        <div className="text-xs opacity-70">Time</div>
      </div>
    </div>
  );
}

function TournamentBracket({ tournament, currentMatch, isDarkMode }) {
  return (
    <div className={`p-6 rounded-xl ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg overflow-x-auto`}>
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <BarChart3 className="w-6 h-6" />
        Tournament Bracket
      </h2>
      <div className="flex gap-8">
        {tournament.rounds.map((round, rIdx) => (
          <div key={rIdx} className="flex flex-col gap-4 min-w-[200px]">
            <div className="font-bold text-center mb-2">Round {rIdx + 1}</div>
            {round.matches.map((match, mIdx) => (
              <div
                key={mIdx}
                className={`p-4 rounded-lg border-2 transition-all ${
                  currentMatch?.id === match.id
                    ? 'border-blue-500 shadow-lg scale-105'
                    : 'border-gray-600'
                } ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}`}
              >
                <div className="space-y-2">
                  <div className="font-semibold text-sm">
                    {ALGORITHMS.find(a => a.id === match.algo1)?.name}
                  </div>
                  <div className="text-center text-xs opacity-70">VS</div>
                  <div className="font-semibold text-sm">
                    {ALGORITHMS.find(a => a.id === match.algo2)?.name}
                  </div>
                  {match.winner && (
                    <div className="text-green-500 text-center text-xs mt-2 font-bold">
                      ✓ {ALGORITHMS.find(a => a.id === match.winner)?.name}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}