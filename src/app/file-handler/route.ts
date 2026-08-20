import { NextRequest, NextResponse } from 'next/server';

// Handle file open requests from File Handling API
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    // Get the file from the request
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    
    // Build redirect URL with file parameters
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('sharedFileName', file.name);
    redirectUrl.searchParams.set('sharedFileSize', file.size.toString());
    redirectUrl.searchParams.set('sharedMimeType', file.type);
    redirectUrl.searchParams.set('importSource', 'file-handler');
    
    // For small files, convert to base64
    if (file.size < 500000) { // 500KB limit for URL params
      const buffer = await file.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      redirectUrl.searchParams.set('sharedFileData', base64);
    }
    
    // Redirect to app with file data
    return NextResponse.redirect(redirectUrl.toString());
  } catch (error) {
    console.error('File handler error:', error);
    return NextResponse.redirect(new URL('/?error=file-handler-failed', request.url).toString());
  }
}

// Handle GET requests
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
