import React, { useRef, useCallback } from 'react';
import { PersonStats, CATEGORIES, CategoryType } from '../types';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download } from 'lucide-react';
import * as htmlToImage from 'html-to-image';

interface Props {
  personStats: PersonStats[];
}

export const PersonTrendCharts: React.FC<Props> = ({ personStats }) => {
  const chartRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const downloadChart = useCallback((id: string, name: string) => {
    const node = chartRefs.current[id];
    if (node) {
      htmlToImage.toPng(node, { backgroundColor: '#ffffff' })
        .then((dataUrl) => {
          const link = document.createElement('a');
          link.download = `${name}.png`;
          link.href = dataUrl;
          link.click();
        });
    }
  }, []);

  if (personStats.length === 0) return null;

  return (
    <div className="space-y-12 mt-12 border-t pt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">负责人不良趋势分析</h2>
      
      {personStats.map((person) => (
        <div key={person.name} className="bg-slate-50 p-6 rounded-xl border border-slate-200">
          <h3 className="text-xl font-bold mb-4 text-slate-700 border-b pb-2">{person.name}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CATEGORIES.map((cat, idx) => {
              const data = person.data.map(d => ({
                name: d.monthLabel,
                value: d.categories[cat]
              }));
              
              // Only render if there is data at all for this person in this category
              const hasData = data.some(d => d.value > 0);
              const chartId = `${person.name}-${cat}`;

              return (
                <div key={cat} className="bg-white p-4 rounded shadow-sm opacity-100">
                  <div className="flex justify-between items-center mb-2">
                     <h4 className="font-semibold text-sm text-gray-600">{cat}趋势</h4>
                     <button onClick={() => downloadChart(chartId, `${person.name}-${cat}`)}>
                       <Download className="w-4 h-4 text-gray-400 hover:text-blue-500"/>
                     </button>
                  </div>
                 
                  <div ref={el => chartRefs.current[chartId] = el} className="h-48 w-full bg-white">
                    {hasData ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={data} margin={{top:20, right:5, bottom:5, left:0}}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" tick={{fontSize: 10}} interval={1} />
                          <YAxis allowDecimals={false} tick={{fontSize: 10}} />
                          <Tooltip />
                          <Bar dataKey="value" name="不良数" barSize={20} fill="#8884d8" />
                          <Line 
                            type="monotone" 
                            dataKey="value" 
                            stroke="#ff7300" 
                            strokeWidth={2} 
                            dot={false}
                            label={{ position: 'top', fill: '#ff7300', fontSize: 10 }}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-gray-300">
                        无不良记录
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};