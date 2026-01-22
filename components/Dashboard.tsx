import React, { useState, useRef, useCallback } from 'react';
import { 
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Cell, LabelList 
} from 'recharts';
import { Download } from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { AggregatedData, CATEGORIES, CategoryType } from '../types';
import { PersonAnalysisModal } from './PersonAnalysisModal';

interface Props {
  data: AggregatedData[];
  referenceValue: number;
}

export const Dashboard: React.FC<Props> = ({ data, referenceValue }) => {
  const [selectedBar, setSelectedBar] = useState<{ month: number, category: CategoryType, data: AggregatedData } | null>(null);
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
        })
        .catch((err) => {
          console.error('Error downloading chart', err);
        });
    }
  }, []);

  // Updated to accept the data entry directly from Bar click
  const handleBarClick = (data: any, category: CategoryType) => {
    // data represents the chart entry which contains the spread AggregatedData
    if (data) {
      setSelectedBar({
        month: data.month,
        category: category,
        data: data
      });
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length > 0) {
      const dataPoint = payload[0].payload;
      
      return (
        <div className="bg-white p-4 border border-slate-200 shadow-xl rounded-lg text-sm z-50 min-w-[150px]">
          <p className="font-bold mb-2 text-slate-800 border-b pb-1">{label}</p>
          <div className="space-y-1.5">
            <p className="text-blue-600 font-semibold flex justify-between">
              <span>合格率:</span> 
              <span>{dataPoint.passRate}%</span>
            </p>
            <p className="text-slate-600 flex justify-between">
              <span>检验数:</span> 
              <span className="font-mono">{dataPoint.totalInspected}</span>
            </p>
            <p className="text-red-500 flex justify-between">
              <span>不良数:</span> 
              <span className="font-mono">{dataPoint.totalDefects}</span>
            </p>
          </div>
          <p className="text-xs text-slate-400 mt-2 pt-1 border-t italic text-center">
            点击柱状图查看负责人分布
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {CATEGORIES.map((category, idx) => {
        // Prepare data for this specific category chart
        const chartData = data.map(m => ({
          name: m.monthLabel,
          passRate: m.categories[category].passRate,
          totalInspected: m.categories[category].totalInspected,
          totalDefects: m.categories[category].totalDefects,
          ...m 
        }));

        const refId = `chart-${idx}`;

        return (
          <div key={category} className="bg-white p-6 rounded-xl shadow-md border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
                {category}质量趋势
              </h2>
              <button 
                onClick={() => downloadChart(refId, `${category}-质量趋势`)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                <Download className="w-4 h-4" /> 导出图片
              </button>
            </div>

            {/* Added ID for Excel export capture */}
            <div id={`dashboard-chart-${category}`} ref={el => chartRefs.current[refId] = el} className="h-[400px] w-full bg-white p-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" />
                  <YAxis yAxisId="left" orientation="left" label={{ value: '合格率 (%)', angle: -90, position: 'insideLeft' }} domain={[80, 100]} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }} />
                  <Legend />
                  <ReferenceLine yAxisId="left" y={referenceValue} label={{ value: `${referenceValue}% 目标`, position: 'right', fill: 'red', fontSize: 12 }} stroke="red" strokeDasharray="3 3" />
                  
                  {/* Moved onClick to Bar and Cell logic remains for coloring */}
                  <Bar 
                    yAxisId="left" 
                    dataKey="passRate" 
                    name="合格率" 
                    barSize={40} 
                    cursor="pointer"
                    onClick={(data) => handleBarClick(data, category)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.passRate < referenceValue ? '#ef4444' : '#3b82f6'} />
                    ))}
                  </Bar>
                  <Line 
                    yAxisId="left" 
                    type="monotone" 
                    dataKey="passRate" 
                    name="趋势" 
                    stroke="#f59e0b" 
                    strokeWidth={2} 
                    dot={{ r: 4 }} 
                    activeDot={{ r: 6 }}
                    label={{ 
                        position: 'top', 
                        fill: '#f59e0b', 
                        fontSize: 12, 
                        fontWeight: 'bold',
                        formatter: (value: number) => `${value}%` 
                    }} 
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
             <p className="text-xs text-gray-400 mt-2 text-center">点击柱状图任意位置可查看当月负责人不良分布详情</p>
          </div>
        );
      })}

      {selectedBar && (
        <PersonAnalysisModal 
          isOpen={!!selectedBar}
          onClose={() => setSelectedBar(null)}
          data={selectedBar.data}
          category={selectedBar.category}
        />
      )}
    </div>
  );
};