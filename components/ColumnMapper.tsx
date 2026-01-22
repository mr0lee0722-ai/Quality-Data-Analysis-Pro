import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { ColumnMapping, MonthlyData, ColumnDefinition } from '../types';
import { getSheetData } from '../utils/excelProcessor';

interface Props {
  monthlyData: MonthlyData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (mapping: ColumnMapping) => void;
  initialMapping: ColumnMapping | null;
}

export const ColumnMapper: React.FC<Props> = ({ monthlyData, isOpen, onClose, onSave, initialMapping }) => {
  const [activeSheet, setActiveSheet] = useState<string>('');
  const [sheetData, setSheetData] = useState<any[][]>([]);
  const [selectedMapping, setSelectedMapping] = useState<Partial<ColumnMapping>>({});
  const [mode, setMode] = useState<keyof ColumnMapping | null>(null);

  useEffect(() => {
    if (isOpen && monthlyData.workbook) {
      const sheets = monthlyData.workbook.SheetNames;
      // If we have an existing mapping for the FIRST field, use its sheet as default active sheet, otherwise first sheet
      const initialSheet = initialMapping?.process?.sheetName && sheets.includes(initialMapping.process.sheetName)
        ? initialMapping.process.sheetName
        : sheets[0];
        
      setActiveSheet(initialSheet);
      
      if (initialMapping) {
        setSelectedMapping(initialMapping);
      } else {
        setSelectedMapping({});
      }
    }
  }, [isOpen, monthlyData, initialMapping]);

  useEffect(() => {
    if (activeSheet && monthlyData.workbook) {
      const data = getSheetData(monthlyData.workbook, activeSheet);
      // Limit preview to top 20 rows for performance
      setSheetData(data.slice(0, 20));
    }
  }, [activeSheet, monthlyData]);

  if (!isOpen || !monthlyData.workbook) return null;

  const handleCellClick = (colIndex: number) => {
    if (mode && monthlyData.workbook) {
      // Find the index of the current sheet to store it
      const sheetIndex = monthlyData.workbook.SheetNames.indexOf(activeSheet);
      
      setSelectedMapping(prev => ({
        ...prev,
        [mode]: {
          sheetName: activeSheet,
          sheetIndex: sheetIndex !== -1 ? sheetIndex : 0, // Store the index
          colIndex: colIndex
        }
      }));
      setMode(null);
    }
  };

  const isConfigured = (key: keyof ColumnMapping) => selectedMapping[key] !== undefined;

  const handleSave = () => {
    if (
      selectedMapping.defect &&
      selectedMapping.process &&
      selectedMapping.person &&
      selectedMapping.category &&
      selectedMapping.inspectionCount
    ) {
      onSave(selectedMapping as ColumnMapping);
    } else {
      alert('请完成所有列的配置');
    }
  };

  const getColLetter = (idx: number) => {
    let letter = '';
    while (idx >= 0) {
      letter = String.fromCharCode((idx % 26) + 65) + letter;
      idx = Math.floor(idx / 26) - 1;
    }
    return letter;
  };

  const fields: { key: keyof ColumnMapping, label: string }[] = [
    { key: 'process', label: '检验工序 (用于分类)' },
    { key: 'defect', label: '不良数' },
    { key: 'person', label: '负责人' },
    { key: 'category', label: '产品类别 (用于检验数)' },
    { key: 'inspectionCount', label: '检验数' },
  ];

  // Calculate maximum columns to ensure proper grid rendering even with sparse rows
  const maxCols = sheetData.reduce((max, row) => Math.max(max, row.length), 0) || 26; // Default to 26 cols if empty
  const columns = Array.from({ length: maxCols }, (_, i) => i);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
          <h3 className="font-bold text-lg text-gray-800">
            配置数据列 - {monthlyData.fileName}
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Controls */}
          <div className="w-80 bg-gray-50 p-4 border-r overflow-y-auto flex flex-col gap-4">
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">当前查看工作表</label>
              <select 
                className="w-full p-2 border rounded"
                value={activeSheet}
                onChange={(e) => setActiveSheet(e.target.value)}
              >
                {monthlyData.workbook.SheetNames.map((name: string) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">注意：不同字段可选择不同工作表中的列</p>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-gray-500 font-medium">点击下方按钮，然后在右侧表格点击对应列</p>
              {fields.map(field => {
                 const config = selectedMapping[field.key];
                 return (
                  <button
                    key={field.key}
                    onClick={() => setMode(field.key === mode ? null : field.key)}
                    className={`w-full p-3 text-left text-sm rounded transition-colors flex flex-col gap-1
                      ${mode === field.key ? 'ring-2 ring-blue-500 bg-blue-100' : 'bg-white border hover:bg-gray-100'}
                      ${config ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-gray-300'}
                    `}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className="font-medium">{field.label.split(' ')[0]}</span>
                      {config && (
                        <span className="bg-green-100 text-green-700 px-2 py-0.5 text-xs rounded font-mono truncate max-w-[100px]" title={config.sheetName}>
                          {config.sheetName}!{getColLetter(config.colIndex)}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500">{field.label.split('(')[1]?.replace(')','')}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-4 border-t">
              <button
                onClick={handleSave}
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 font-medium flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" /> 保存配置
              </button>
            </div>
          </div>

          {/* Excel Grid Preview */}
          <div className="flex-1 overflow-auto bg-gray-100 p-4 relative">
             {/* Use inline-block to allow table to expand naturally and create scrollable area */}
            <div className="inline-block min-w-full bg-white shadow rounded">
              <table className="border-collapse text-sm w-full table-auto">
                <thead>
                  <tr>
                    <th className="bg-gray-200 border p-2 w-10 sticky top-0 left-0 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">#</th>
                    {columns.map((colIdx) => {
                      // Check if this column is selected for any field on the ACTIVE sheet
                      const fieldKey = (Object.keys(selectedMapping) as Array<keyof ColumnMapping>).find(k => {
                          const conf = selectedMapping[k];
                          return conf?.sheetName === activeSheet && conf?.colIndex === colIdx;
                      });
                      const label = fields.find(f => f.key === fieldKey)?.label;

                      return (
                        <th 
                          key={colIdx} 
                          className={`border p-2 min-w-[100px] cursor-pointer sticky top-0 z-0 transition-colors
                            ${mode ? 'hover:bg-blue-100' : ''}
                            ${fieldKey ? 'bg-green-100 border-green-300' : 'bg-gray-50'}
                          `}
                          onClick={() => handleCellClick(colIdx)}
                        >
                          <div className="font-bold mb-1">{getColLetter(colIdx)}</div>
                          {fieldKey && <div className="text-xs text-green-700 font-normal truncate">{label?.split(' ')[0]}</div>}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {sheetData.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-gray-50">
                      <td className="bg-gray-100 border p-2 text-center text-xs text-gray-500 sticky left-0 font-mono shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        {rowIdx + 1}
                      </td>
                      {columns.map((colIdx) => {
                         const cell = row[colIdx];
                         // Highlight logic
                         const isSelected = Object.values(selectedMapping).some((conf: any) => 
                             conf?.sheetName === activeSheet && conf?.colIndex === colIdx
                         );

                         return (
                          <td 
                            key={colIdx} 
                            className={`border p-2 truncate max-w-[200px] h-8
                              ${isSelected ? 'bg-green-50' : ''}
                            `}
                            onClick={() => handleCellClick(colIdx)}
                            title={cell !== undefined && cell !== null ? String(cell) : ''}
                          >
                            {cell !== undefined && cell !== null ? String(cell) : ''}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {sheetData.length === 0 && (
                <div className="p-10 text-center text-gray-500">
                  当前工作表为空或无法读取预览数据
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};