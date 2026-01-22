import * as XLSX from 'xlsx';
import { AggregatedData, CategoryType, ColumnDefinition, MonthlyData, PersonStats, CATEGORIES, MONTHS } from '../types';

export const readExcelFile = async (file: File): Promise<XLSX.WorkBook> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        resolve(workbook);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
};

export const getSheetData = (workbook: XLSX.WorkBook, sheetName: string): any[][] => {
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) return [];
  // Use defval: '' to ensure empty cells are returned as empty strings instead of undefined/skipped
  return XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
};

// Main processing logic based on user mappings
export const processAllData = (
  monthlyFiles: MonthlyData[]
): { aggregated: AggregatedData[], personStats: PersonStats[] } => {
  
  const aggregated: AggregatedData[] = MONTHS.map((label, idx) => ({
    month: idx + 1,
    monthLabel: label,
    categories: {
      [CategoryType.FirstPiece]: { totalInspected: 0, totalDefects: 0, passRate: 100, defectsByPerson: {} },
      [CategoryType.Patrol]: { totalInspected: 0, totalDefects: 0, passRate: 100, defectsByPerson: {} },
      [CategoryType.Finished]: { totalInspected: 0, totalDefects: 0, passRate: 100, defectsByPerson: {} },
    }
  }));

  const personMap: Record<string, PersonStats['data']> = {};

  monthlyFiles.forEach((mFile) => {
    if (!mFile.file || !mFile.mapping || !mFile.workbook) return;

    const mapping = mFile.mapping;
    const monthIdx = mFile.monthIndex;

    // Identify all sheets needed for this mapping
    const requiredSheets = new Set([
      mapping.defect.sheetName,
      mapping.process.sheetName,
      mapping.person.sheetName,
      mapping.category.sheetName,
      mapping.inspectionCount.sheetName
    ]);

    // Load data from all required sheets
    const loadedSheets: Record<string, any[][]> = {};
    let maxRows = 0;

    requiredSheets.forEach(sheetName => {
      const data = getSheetData(mFile.workbook!, sheetName);
      loadedSheets[sheetName] = data;
      if (data.length > maxRows) maxRows = data.length;
    });

    // Helper to get value safely from the correct sheet
    const getCellValue = (def: ColumnDefinition, rowIndex: number): any => {
      const sheetData = loadedSheets[def.sheetName];
      if (!sheetData || !sheetData[rowIndex]) return undefined;
      return sheetData[rowIndex][def.colIndex];
    };

    // Skip header (assume row 0 is header)
    for (let i = 1; i < maxRows; i++) {
      const processVal = String(getCellValue(mapping.process, i) || '');
      const categoryVal = String(getCellValue(mapping.category, i) || '');
      const defectCount = parseFloat(getCellValue(mapping.defect, i)) || 0;
      const inspectCount = parseFloat(getCellValue(mapping.inspectionCount, i)) || 0;
      const personName = String(getCellValue(mapping.person, i) || '').trim();

      // Determine Category for Defect Count (from 'Inspection Process')
      let defectCategory: CategoryType | null = null;
      if (processVal.includes('首件')) defectCategory = CategoryType.FirstPiece;
      else if (processVal.includes('巡线')) defectCategory = CategoryType.Patrol;
      else if (processVal.includes('成品') || processVal.includes('抽查')) defectCategory = CategoryType.Finished;

      // Determine Category for Inspection Count (from 'Product Category')
      let inspectCategory: CategoryType | null = null;
      if (categoryVal.includes('首件')) inspectCategory = CategoryType.FirstPiece;
      else if (categoryVal.includes('巡线')) inspectCategory = CategoryType.Patrol;
      else if (categoryVal.includes('成品') || categoryVal.includes('抽查')) inspectCategory = CategoryType.Finished;

      // 1. Accumulate Inspection Counts
      if (inspectCategory) {
        aggregated[monthIdx].categories[inspectCategory].totalInspected += inspectCount;
      }

      // 2. Accumulate Defects
      if (defectCategory) {
        aggregated[monthIdx].categories[defectCategory].totalDefects += defectCount;
        
        // Track per person defects
        if (personName && defectCount > 0) {
           const catData = aggregated[monthIdx].categories[defectCategory];
           catData.defectsByPerson[personName] = (catData.defectsByPerson[personName] || 0) + defectCount;

           // Global Person Stats
           if (!personMap[personName]) {
             personMap[personName] = MONTHS.map((lbl, idx) => ({
               month: idx + 1,
               monthLabel: lbl,
               categories: {
                 [CategoryType.FirstPiece]: 0,
                 [CategoryType.Patrol]: 0,
                 [CategoryType.Finished]: 0,
               }
             }));
           }
           personMap[personName][monthIdx].categories[defectCategory] += defectCount;
        }
      }
    }
  });

  // Calculate Rates
  aggregated.forEach(data => {
    CATEGORIES.forEach(cat => {
      const stats = data.categories[cat];
      if (stats.totalInspected > 0) {
        // Pass Rate = (Total - Defects) / Total * 100
        const safeDefects = Math.min(stats.totalDefects, stats.totalInspected);
        stats.passRate = ((stats.totalInspected - safeDefects) / stats.totalInspected) * 100;
      } else {
        if (stats.totalDefects === 0) stats.passRate = 100;
        else stats.passRate = 0; 
      }
      stats.passRate = Math.round(stats.passRate * 100) / 100;
    });
  });

  const personStats: PersonStats[] = Object.entries(personMap).map(([name, data]) => ({
    name,
    data
  })).sort((a,b) => a.name.localeCompare(b.name));

  return { aggregated, personStats };
};
