export interface FlooringProduct {
  id: string;
  name: string;
  textureUrl: string;
}

export async function fetchProductsFromDrive(folderId: string): Promise<FlooringProduct[]> {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_DRIVE_API_KEY is not configured in secrets.');
  }

  const url = `https://www.googleapis.com/drive/v3/files?q='${folderId}'+in+parents&fields=files(id,name,mimeType,webContentLink)&key=${apiKey}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    const errText = await response.text();
    console.error("Drive API Error:", errText);
    throw new Error(`Failed to fetch from Google Drive: ${response.statusText}. Ensure the API key has Drive API enabled and the folder is public.`);
  }
  
  const data = await response.json();
  
  return data.files
    .filter((f: any) => f.mimeType.startsWith('image/'))
    .map((f: any) => {
      const name = f.name.replace(/\.[^/.]+$/, "");
      return {
        id: f.id,
        name: name,
        textureUrl: `https://drive.google.com/uc?id=${f.id}`
      };
    })
    .sort((a: FlooringProduct, b: FlooringProduct) => a.name.localeCompare(b.name));
}
