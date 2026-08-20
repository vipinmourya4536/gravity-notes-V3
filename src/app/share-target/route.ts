import { NextRequest, NextResponse } from 'next/server';

// Handle POST requests from Web Share Target API
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Extract shared content
    const title = formData.get('title') as string | null;
    const text = formData.get('text') as string | null;
    const url = formData.get('url') as string | null;
    const file = formData.get('file') as File | null;
    
    // Build redirect URL with parameters
    const redirectUrl = new URL('/', request.url);
    
    // Add shared content as URL parameters
    if (title) redirectUrl.searchParams.set('sharedTitle', title);
    if (text) redirectUrl.searchParams.set('sharedText', text);
    if (url) redirectUrl.searchParams.set('sharedUrl', url);
    
    // Handle file
    if (file && file.size > 0) {
      redirectUrl.searchParams.set('sharedFileName', file.name);
      redirectUrl.searchParams.set('sharedFileSize', file.size.toString());
      redirectUrl.searchParams.set('sharedMimeType', file.type);
      redirectUrl.searchParams.set('importSource', 'share-target');
      
      // For small files, convert to base64
      if (file.size < 500000) { // 500KB limit for URL params
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        redirectUrl.searchParams.set('sharedFileData', base64);
      }
    }
    
    // Redirect back to main app with shared content
    return NextResponse.redirect(redirectUrl.toString());
  } catch (error) {
    console.error('Share target error:', error);
    return NextResponse.redirect(new URL('/?error=share-failed', request.url).toString());
  }
}

// Handle GET requests (fallback)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // If there are parameters, redirect to home with them
  if (searchParams.size > 0) {
    const redirectUrl = new URL('/', request.url);
    searchParams.forEach((value, key) => {
      redirectUrl.searchParams.set(key, value);
    });
    return NextResponse.redirect(redirectUrl.toString());
  }
  
  // Otherwise redirect to home
  return NextResponse.redirect(new URL('/', request.url).toString());
}
