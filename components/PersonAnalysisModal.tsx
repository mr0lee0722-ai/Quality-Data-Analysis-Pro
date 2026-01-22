import React from 'react';
import { X, User } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip as ReTooltip, Legend, ResponsiveContainer } from 'recharts';
import { AggregatedData, CategoryType } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  data: AggregatedData;
  category: CategoryType;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ef4444', '#f97316'];

export const PersonAnalysisModal: React.FC<Props> = ({ isOpen, onClose, data, category }) => {
  if (!isOpen) return null;

  const defectsMap = data.categories[category].defectsByPerson;
  const totalDefects = data.categories[category].totalDefects;

  const chartData = Object.entries(defectsMap).map(([name, count]) => ({
    name,
    value: Number(count),
    percentage: totalDefects > 0 ? ((Number(count) / totalDefects) * 100).toFixed(1) : 0
  })).sort((a, b) => b.value - a.value);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl animate-in fade-in zoom-in duration-200">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
          <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            {data.monthLabel} - {category} - 负责人不良分析
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 flex flex-col md:flex-row gap-6">
          <div className="flex-1 min-h-[300px]">
            {chartData.length > 0 ? (
               <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                无不良数据
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto max-h-[300px]">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-2 text-left">负责人</th>
                  <th className="p-2 text-right">不良数</th>
                  <th className="p-2 text-right">占比</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((item, idx) => (
                  <tr key={idx} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="p-2 font-medium flex items-center gap-2">
                      <span 
                        className="w-3 h-3 rounded-full block" 
                        style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                      ></span>
                      {item.name}
                    </td>
                    <td className="p-2 text-right">{item.value}</td>
                    <td className="p-2 text-right">{item.percentage}%</td>
                  </tr>
                ))}
                {chartData.length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-gray-500">无数据</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
