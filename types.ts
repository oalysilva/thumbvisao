export interface ThumbnailData {
  originalImage: string | null;
  script: string;
  generatedTitle: string;
  isGenerating: boolean;
}

export interface GeneratedContent {
  title: string;
}

export const BRAND_COLORS = {
  primary: '#910609', // Updated deep red
  primaryRgb: '145, 6, 9', // RGB for rgba usage
  secondary: '#7A0508', // Darker shade for contrast if needed
  text: '#FFFFFF',
};