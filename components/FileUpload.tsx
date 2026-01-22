import React, { useRef } from 'react';
import { Upload, FileSpreadsheet, Settings } from 'lucide-react';
import { MonthlyData, MONTHS } from '../types';

interface Props {
  data: MonthlyData[];
  onUpload: (index: number, file: File) => void;
  onConfigure: (index: number) => void;
}

export const FileUpload: React.FC<Props> = ({ data, onUpload, onConfigure }) => {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUpload(index, e.target.files[0]);
    }
  };

  const triggerUpload = (index: number) => {
    inputRefs.current[index]?.click();
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
      {data.map((item, index) => (
        <div 
          key={index} 
          className={`relative border-2 rounded-lg p-4 flex flex-col items-center justify-center transition-all h-32
            ${item.file 
              ? 'border-green-500 bg-green-50' 
              : 'border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}
        >
          <div className="absolute top-2 left-2 text-xs font-bold text-gray-500 bg-white px-2 py-1 rounded shadow-sm">
            {MONTHS[index]}
          </div>

          <input
            type="file"
            accept=".xlsx, .xls"
            className="hidden"
            ref={el => inputRefs.current[index] = el}
            onChange={(e) => handleFileChange(index, e)}
          />

          {item.file ? (
            <div className="flex flex-col items-center w-full">
              <FileSpreadsheet className="w-8 h-8 text-green-600 mb-2" />
              <span className="text-xs text-center text-gray-700 truncate w-full px-2" title={item.file.name}>
                {item.file.name}
              </span>
              <div className="flex gap-2 mt-2">
                 <button 
                  onClick={() => triggerUpload(index)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  更换
                </button>
                <button 
                  onClick={() => onConfigure(index)}
                  className={`text-xs flex items-center gap-1 ${item.mapping ? 'text-green-700 font-bold' : 'text-red-600 font-bold animate-pulse'}`}
                >
                  <Settings className="w-3 h-3" />
                  {item.mapping ? '已配置' : '去配置'}
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => triggerUpload(index)}
              className="flex flex-col items-center text-gray-400 hover:text-blue-500"
            >
              <Upload className="w-8 h-8 mb-2" />
              <span className="text-sm">点击上传</span>
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
