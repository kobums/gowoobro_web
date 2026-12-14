import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const locales = ['en', 'ko'];
const defaultLocale = 'ko';

function getLocale(request: NextRequest) {
  // Check cookies or headers if desired, but for now simple default
  // const acceptLanguage = request.headers.get('accept-language')
  // ... sophisticated logic ...
  return defaultLocale;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Check if there is any supported locale in the pathname
  const pathnameIsMissingLocale = locales.every(
    (locale) => !pathname.startsWith(`/${locale}/`) && pathname !== `/${locale}`
  );

  if (pathnameIsMissingLocale) {
    const locale = getLocale(request);
    
    // Redirect if there is no locale
    return NextResponse.redirect(
      new URL(`/${locale}${pathname === '/' ? '' : pathname}`, request.url)
    );
  }
}

export const config = {
  matcher: [
    // 언어 리다이렉트에서 뺄 경로: api, Next 내부 파일, 루트 정적 파일.
    // 네이버 서치어드바이저 소유 확인 파일은 루트에서 그대로 열려야 한다.
    // 파일 이름을 끝($)까지 고정한다 — 패턴으로 열어 두면 /naver<아무 16진수>.html 이
    // [lang] 세그먼트로 넘어가 홈 화면이 200 으로 렌더링된다(soft-404).
    '/((?!api|_next/static|_next/image|favicon.ico|icon.png|naver802808e8e3004b2949b0ba6271be0fe9\\.html$).*)',
  ],
};
