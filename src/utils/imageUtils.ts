/**
 * Utility functions for handling image URLs and loading
 */

/**
 * Get the full image URL from a relative path
 * @param imagePath - The relative image path from the backend
 * @returns The full URL to the image
 */
export const getImageUrl = (imagePath: string | null | undefined): string | null => {
  if (!imagePath) return null;
  
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'https://localhost:7002';
  return `${baseUrl}${imagePath}`;
};

/**
 * Handle image load errors by hiding the broken image and showing a placeholder
 * @param event - The error event from the img element
 * @param showPlaceholder - Whether to show a placeholder element
 */
export const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>, showPlaceholder = true) => {
  const img = event.target as HTMLImageElement;
  console.log('Image failed to load:', img.src);
  
  if (showPlaceholder) {
    // Hide the broken image
    img.style.display = 'none';
    
    // Show the next sibling element (placeholder) if it exists
    const placeholder = img.nextElementSibling as HTMLElement;
    if (placeholder) {
      placeholder.style.display = 'flex';
    }
  }
};

/**
 * Check if the backend server is running by testing image availability
 * @param imagePath - A sample image path to test
 * @returns Promise<boolean> - Whether the server is responding
 */
export const checkServerStatus = async (imagePath?: string): Promise<boolean> => {
  try {
    const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'https://localhost:7002';
    const testUrl = imagePath ? getImageUrl(imagePath) : `${baseUrl}/uploads/`;
    
    const response = await fetch(testUrl!, { method: 'HEAD' });
    return response.ok || response.status === 404; // 404 is OK, means server is running
  } catch (error) {
    console.error('Server status check failed:', error);
    return false;
  }
};