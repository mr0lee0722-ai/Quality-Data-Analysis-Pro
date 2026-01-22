export interface MonthlyData {
  monthIndex: number; // 0-11
  file: File | null;
  data: any[][] | null; // Raw Excel data of the selected sheet
  workbook: any | null; // XLSX Workbook object
  mapping: ColumnMapping | null;
  fileName: string;
}

export interface ColumnDefinition {
  sheetName: string;
  sheetIndex?: number; // Optional index to track sheet position (0-based)
  colIndex: number;
}

export interface ColumnMapping {
  defect: ColumnDefinition;
  process: ColumnDefinition;
  person: ColumnDefinition;
  category: ColumnDefinition;
  inspectionCount: ColumnDefinition;
}

export interface AggregatedData {
  month: number; // 1-12
  monthLabel: string;
  categories: {
    [key in CategoryType]: {
      totalInspected: number;
      totalDefects: number;
      passRate: number; // Percentage 0-100
      defectsByPerson: Record<string, number>;
    }
  }
}

export enum CategoryType {
  FirstPiece = '首件',
  Patrol = '巡线',
  Finished = '成品抽查'
}

export interface PersonStats {
  name: string;
  data: {
    month: number;
    monthLabel: string;
    categories: {
      [key in CategoryType]: number; // Defect count
    }
  }[];
}

export const CATEGORIES = [CategoryType.FirstPiece, CategoryType.Patrol, CategoryType.Finished];

export const MONTHS = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月'
];
