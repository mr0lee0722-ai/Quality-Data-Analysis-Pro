import React, { useState, useMemo } from 'react';
import ExcelJS from 'exceljs';
import * as htmlToImage from 'html-to-image';
import { FileSpreadsheet, Save, Settings } from 'lucide-react';
import { MonthlyData, ColumnMapping, MONTHS, AggregatedData, CATEGORIES } from './types';
import { readExcelFile, processAllData } from './utils/excelProcessor';
import { FileUpload } from './components/FileUpload';
import { ColumnMapper } from './components/ColumnMapper';
import { Dashboard } from './components/Dashboard';
import { PersonTrendCharts } from './components/PersonTrendCharts';

const App: React.FC = () => {
  // Initialize state for 12 months
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>(
    Array(12).fill(null).map((_, idx) => ({
      monthIndex: idx,
      file: null,
      data: null,
      workbook: null,
      mapping: null,
      fileName: ''
    }))
  );

  const [configuringIndex, setConfiguringIndex] = useState<number | null>(null);
  const [referenceValue, setReferenceValue] = useState<number>(98);
  const [lastMapping, setLastMapping] = useState<ColumnMapping | null>(null);

  const handleFileUpload = async (index: number, file: File) => {
    try {
      const workbook = await readExcelFile(file);
      const newSheetNames = workbook.SheetNames;
      
      setMonthlyData(prev => {
        const newData = [...prev];
        let mapping = newData[index].mapping;
        
        // If no mapping exists for this month, try to use the last mapping
        if (!mapping && lastMapping) {
           // We need to adapt the lastMapping to the new file
           // Key change: Use sheetIndex to find the correct sheet name in the new file
           const newMapping: ColumnMapping = { ...lastMapping } as ColumnMapping;
           
           (Object.keys(newMapping) as Array<keyof ColumnMapping>).forEach(key => {
             const oldDef = newMapping[key];
             if (oldDef) {
               let targetSheetName = oldDef.sheetName;
               let targetSheetIndex = 0;

               // If we have a stored index, use it to lookup the new sheet name
               if (typeof oldDef.sheetIndex === 'number') {
                 if (newSheetNames[oldDef.sheetIndex]) {
                   targetSheetName = newSheetNames[oldDef.sheetIndex];
                   targetSheetIndex = oldDef.sheetIndex;
                 } else {
                   // Index out of bounds (e.g. prev file had 3 sheets, this has 1), default to first
                   targetSheetName = newSheetNames[0];
                   targetSheetIndex = 0;
                 }
               } else {
                 // Backward compatibility: if no index, try matching name, else default to first
                 if (!newSheetNames.includes(targetSheetName)) {
                   targetSheetName = newSheetNames[0];
                   targetSheetIndex = 0;
                 } else {
                   targetSheetIndex = newSheetNames.indexOf(targetSheetName);
                 }
               }

               // Update the definition for the new file
               newMapping[key] = {
                 ...oldDef,
                 sheetName: targetSheetName,
                 sheetIndex: targetSheetIndex
               };
             }
           });
           
           mapping = newMapping;
        }

        newData[index] = {
          ...newData[index],
          file,
          workbook,
          fileName: file.name,
          mapping
        };
        return newData;
      });

      // If no mapping exists even after trying defaults, prompt user
      if (!monthlyData[index].mapping && !lastMapping) {
         setConfiguringIndex(index);
      }
    } catch (error) {
      console.error("Error reading file:", error);
      alert("读取 Excel 文件失败，请确保文件格式正确。");
    }
  };

  const handleSaveMapping = (mapping: ColumnMapping) => {
    if (configuringIndex !== null) {
      setLastMapping(mapping); // Store for future defaults
      setMonthlyData(prev => {
        const newData = [...prev];
        newData[configuringIndex] = {
          ...newData[configuringIndex],
          mapping
        };
        return newData;
      });
      setConfiguringIndex(null);
    }
  };

  const exportToExcel = async (aggregated: AggregatedData[]) => {
    try {
      const workbook = new ExcelJS.Workbook();
      
      // 1. Summary Sheet
      const sheet = workbook.addWorksheet('汇总数据');
      sheet.columns = [
        { header: '月份', key: 'month', width: 10 },
        { header: '类别', key: 'category', width: 15 },
        { header: '检验数', key: 'inspected', width: 15 },
        { header: '不良数', key: 'defects', width: 15 },
        { header: '合格率(%)', key: 'passRate', width: 15 },
      ];

      aggregated.forEach(d => {
         Object.entries(d.categories).forEach(([cat, stats]) => {
            sheet.addRow({
              month: d.monthLabel,
              category: cat,
              inspected: stats.totalInspected,
              defects: stats.totalDefects,
              passRate: stats.passRate
            });
         });
      });

      // Style header
      sheet.getRow(1).font = { bold: true };
      
      // 2. Charts Sheet
      const chartSheet = workbook.addWorksheet('图表分析');
      chartSheet.getColumn(1).width = 5; // spacing

      // Capture and add charts
      let currentRow = 2;
      for (const category of CATEGORIES) {
        const chartId = `dashboard-chart-${category}`;
        const chartNode = document.getElementById(chartId);
        
        if (chartNode) {
          // Add Title cell
          chartSheet.getCell(`B${currentRow}`).value = `${category}质量趋势`;
          chartSheet.getCell(`B${currentRow}`).font = { bold: true, size: 14 };
          currentRow += 2;

          try {
            const dataUrl = await htmlToImage.toPng(chartNode, { backgroundColor: '#ffffff' });
            
            const imageId = workbook.addImage({
              base64: dataUrl,
              extension: 'png',
            });

            // Add image to sheet
            chartSheet.addImage(imageId, {
              tl: { col: 1, row: currentRow - 1 }, // col 1 is 'B' (0-indexed)
              ext: { width: 800, height: 400 }
            });

            currentRow += 22; // Approximate height of chart in rows
          } catch (e) {
            console.error(`Failed to capture chart for ${category}`, e);
          }
        }
      }

      // Write and Save
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = '质量数据分析报告.xlsx';
      link.click();
      
    } catch (err) {
      console.error('Export failed', err);
      alert('导出失败，请重试');
    }
  };

  // Compute stats
  const { aggregated, personStats } = useMemo(() => {
    return processAllData(monthlyData);
  }, [monthlyData]);

  const isReady = monthlyData.some(m => m.file && m.mapping);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-800">
             <FileSpreadsheet className="w-6 h-6" />
             <h1 className="text-xl font-bold">质量数据智能分析系统</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg border border-gray-200">
               <span className="text-sm font-medium text-gray-600">目标合格率参考线(%):</span>
               <input 
                 type="number" 
                 value={referenceValue}
                 onChange={(e) => setReferenceValue(Number(e.target.value))}
                 className="w-16 p-1 text-center font-bold text-blue-600 bg-white border rounded focus:ring-2 focus:ring-blue-400 outline-none"
               />
            </div>
            {isReady && (
              <button 
                onClick={() => exportToExcel(aggregated)}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" /> 导出Excel
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Upload Section */}
        <section className="mb-10">
          <h2 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5" /> 数据源配置
          </h2>
          <FileUpload 
            data={monthlyData} 
            onUpload={handleFileUpload} 
            onConfigure={setConfiguringIndex} 
          />
        </section>

        {/* Dashboard Section */}
        {isReady ? (
          <>
            <Dashboard data={aggregated} referenceValue={referenceValue} />
            <PersonTrendCharts personStats={personStats} />
          </>
        ) : (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
             <p className="text-gray-500">请上传至少一个月份的 Excel 数据并完成列配置以生成图表</p>
          </div>
        )}
      </main>

      {/* Configuration Modal */}
      {configuringIndex !== null && monthlyData[configuringIndex] && (
        <ColumnMapper
          isOpen={configuringIndex !== null}
          onClose={() => setConfiguringIndex(null)}
          monthlyData={monthlyData[configuringIndex]}
          initialMapping={monthlyData[configuringIndex].mapping}
          onSave={handleSaveMapping}
        />
      )}
    </div>
  );
};

export default App;