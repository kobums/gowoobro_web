'use client';

import styled from '@emotion/styled';

// 약관 페이지는 앱 안 웹뷰와 스토어 심사에서 열린다. 사이트 헤더·푸터 없이
// 본문만 읽히도록 좁은 한 단으로 둔다.
export const Page = styled.main`
  min-height: 100vh;
  background: #ffffff;
  padding: 3rem 1.25rem 5rem;
`;

export const Column = styled.div`
  max-width: 720px;
  margin: 0 auto;
`;

export const AppLink = styled.a`
  display: inline-block;
  font-size: 0.875rem;
  font-weight: 600;
  color: #6d28d9;
  text-decoration: none;

  &:hover { text-decoration: underline; }
`;

export const DocTitle = styled.h1`
  margin: 0.5rem 0 0.75rem;
  font-size: 1.875rem;
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.02em;
  color: #0f071e;
`;

export const Meta = styled.p`
  margin: 0 0 2.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  font-size: 0.875rem;
  color: #6b7280;
`;

// 본문 위 안내(이전 버전, 시행 예정 버전). 안내 한 줄이 <p> 하나다.
// 본문(LegalDocBody)처럼 낱말 중간에서 줄을 바꾸지 않고, 링크는 통째로 다음 줄로 넘긴다(inline-block).
// 글자를 크게 키워 링크가 한 줄보다 길어지면 그때만 링크 안에서 줄을 바꾼다(max-width).
// 문장과 링크 사이는 여백 대신 띄어쓰기로 띄운다 — 링크가 다음 줄로 넘어가면 띄어쓰기가 사라져 들여 쓰이지 않는다.
export const Notice = styled.div`
  margin: 0 0 2rem;
  padding: 0.75rem 1rem;
  border-radius: 12px;
  background: #f3f0ff;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #4b5563;
  word-break: keep-all;
  overflow-wrap: anywhere;

  p { margin: 0; }
  p + p { margin-top: 0.375rem; }
  a { color: #6d28d9; font-weight: 600; display: inline-block; max-width: 100%; }
`;

export const History = styled.details`
  margin-top: 3.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e5e7eb;
  font-size: 0.875rem;
  color: #4b5563;

  summary {
    cursor: pointer;
    font-weight: 600;
    color: #1f2937;
    width: fit-content;
  }

  ul { margin: 0.75rem 0 0; padding: 0; list-style: none; }
  li { padding: 0.3rem 0; }
  a { color: #6d28d9; }
  a[aria-current='page'] { color: #1f2937; font-weight: 600; text-decoration: none; }
`;
