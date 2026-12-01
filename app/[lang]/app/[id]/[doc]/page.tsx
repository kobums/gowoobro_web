import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProject } from '../../../../api/projects';
import { getCurrentLegalDoc, getLegalDoc, LegalDocResponse } from '../../../../api/legaldocs';
import { getDictionary } from '../../../../get-dictionary';
import LegalDocBody from '../../../../components/LegalDocBody';
import { Page, Column, AppLink, DocTitle, Meta, Notice, History } from '../../../../components/LegalDocStyles';
import { Project } from '../../../../types/models';

// 약관·개인정보 처리방침 페이지.
//   /{lang}/app/{프로젝트 id}/{문서 종류}        지금 시행 중인 버전
//   /{lang}/app/{프로젝트 id}/{문서 종류}?v={id}  다른 버전(이전 버전, 시행 예정 버전)
//
// 내용은 전부 DB(legaldoc_tb)에서 온다. 관리자 화면에서 문서를 등록하면 이 주소가
// 바로 열리므로 앱마다 페이지를 만들어 배포할 필요가 없다. 이 주소는 스토어 등록
// 정보와 앱 안 링크에 박히므로 바꾸면 안 된다.
//
// 시행일이 아직 오지 않은 버전은 '시행 예정'으로 미리 알린다. 개인정보 처리방침은
// 바꾸기 전에 바뀌는 날과 내용을 알려야 한다. 어느 버전이 시행 예정인지는 서버가
// 정한다(upcoming). 시행된 버전이 하나도 없으면 가장 먼저 시행될 버전을 보여 준다.

type Params = Promise<{ lang: string; id: string; doc: string }>;
type SearchParams = Promise<{ v?: string | string[] }>;

// 백엔드와 같은 규칙. 어긋난 값은 API 를 부르지 않고 404 로 끝낸다.
const DOC_TYPE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NUMERIC = /^[1-9]\d{0,15}$/;

interface Loaded extends LegalDocResponse {
  project: Project;
  /** 지금 시행 중인 버전의 id. 시행된 버전이 아직 없으면 null */
  currentId: number | null;
}

// generateMetadata 와 페이지가 같은 요청 안에서 한 번만 조회하도록 묶는다.
const load = cache(async (lang: string, id: string, doc: string, v: string): Promise<Loaded | null> => {
  if (!NUMERIC.test(id) || doc.length > 30 || !DOC_TYPE.test(doc)) return null;
  if (v && !NUMERIC.test(v)) return null;

  const projectId = Number(id);

  try {
    const [{ item: project }, current] = await Promise.all([
      getProject(projectId),
      getCurrentLegalDoc(projectId, doc, lang),
    ]);
    if (!project) return null;

    const currentId = current.item?.id ?? null;
    // 볼 버전: ?v= 가 있으면 그 버전, 없으면 시행 중인 버전, 그것도 없으면 가장 먼저 시행될 버전.
    const wanted = v ? Number(v) : (currentId ?? current.upcoming?.[0]?.id);
    if (!wanted) return null;
    if (wanted === currentId) return { ...current, project, currentId };

    // ?v= 는 누구나 바꿔 넣을 수 있다. 이 페이지의 버전 목록(시행된 버전·시행 예정 버전)에 있는 것만 연다.
    // 다른 언어·다른 문서의 id 나 서버가 공개하지 않는 버전은 404 다.
    const listed = [...(current.versions ?? []), ...(current.upcoming ?? [])].some(x => x.id === wanted);
    if (!listed) return null;

    const other = await getLegalDoc(wanted);
    if (!other.item || other.item.project !== projectId || other.item.type !== doc) return null;

    return { ...other, project, currentId };
  } catch {
    return null;
  }
});

const firstParam = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || '';

const formatDate = (date: string, lang: string) => {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  // 시행일은 날짜일 뿐이라 시간대에 따라 하루 밀리지 않도록 UTC 로 고정한다.
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ko-KR', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
};

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const { lang, id, doc } = await params;
  const data = await load(lang, id, doc, firstParam((await searchParams).v));
  if (!data?.item) return {};

  return {
    title: `${data.item.title} | ${data.project.title}`,
    // 이전 버전·시행 예정 버전이 검색 결과에 현재 문서처럼 뜨지 않게 한다.
    robots: data.item.id === data.currentId ? undefined : { index: false },
  };
}

export default async function LegalDocPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { lang, id, doc } = await params;
  const data = await load(lang, id, doc, firstParam((await searchParams).v));
  if (!data?.item) notFound();

  const { item, project, currentId, versions = [], upcoming = [], today } = data;
  const t = (await getDictionary(lang)).legal;
  const base = `/${lang}/app/${project.id}/${doc}`;
  const isCurrent = item.id === currentId;
  // 서버 기준 오늘(한국 시간)보다 시행일이 늦으면 아직 시행 전인 버전이다.
  const isUpcoming = !!today && item.effectivedate > today;
  // 보고 있는 버전 다음에 시행될 버전들. 현재 버전을 보면 시행 예정 전부, 시행 예정 버전을 보면 그 뒤의 것들이다.
  // (시행된 버전이 아직 없으면 첫 시행 예정 버전이 기본으로 보이므로, 그 뒤 버전의 링크도 여기서 나간다.)
  const next = isCurrent ? upcoming : isUpcoming ? upcoming.filter(u => u.effectivedate > item.effectivedate) : [];
  const versionLabel = (version: number) => t.version.replace('{version}', String(version));

  // 본문은 문서의 언어(item.lang)지만, 안내·날짜·버전 목록은 주소의 언어(lang)로 쓴다. 화면 읽기 프로그램이
  // 알맞은 말로 읽도록 lang 을 따로 단다(/en 에 한국어 문서가 대신 나올 때 둘이 다르다).
  return (
    <Page lang={item.lang}>
      <Column>
        <AppLink href={`/${lang}/app/${project.id}`}>{project.title}</AppLink>
        <DocTitle>{item.title}</DocTitle>
        <Meta lang={lang}>
          {t.effective} {formatDate(item.effectivedate, lang)} · {versionLabel(item.version)}
        </Meta>

        {(!isCurrent || next.length > 0) && (
          <Notice lang={lang}>
            {isUpcoming ? (
              <p>
                {t.pending_notice.replace('{date}', formatDate(item.effectivedate, lang))}
                {currentId !== null && <>{' '}<a href={base}>{t.view_current}</a></>}
              </p>
            ) : !isCurrent && (
              <p>
                {t.old_notice}{' '}
                <a href={base}>{t.view_current}</a>
              </p>
            )}
            {next.map(u => (
              <p key={u.id}>
                {t.upcoming_notice.replace('{date}', formatDate(u.effectivedate, lang))}{' '}
                <a href={`${base}?v=${u.id}`}>{t.view_version.replace('{version}', String(u.version))}</a>
              </p>
            ))}
          </Notice>
        )}

        <LegalDocBody body={item.body} />

        {versions.length > 1 && (
          <History lang={lang}>
            <summary>{t.history}</summary>
            <ul>
              {versions.map((v, i) => (
                <li key={v.id}>
                  <a href={i === 0 ? base : `${base}?v=${v.id}`} aria-current={v.id === item.id ? 'page' : undefined}>
                    {versionLabel(v.version)} · {formatDate(v.effectivedate, lang)}
                    {i === 0 && ` (${t.current})`}
                  </a>
                </li>
              ))}
            </ul>
          </History>
        )}
      </Column>
    </Page>
  );
}
