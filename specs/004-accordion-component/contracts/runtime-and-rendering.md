# Contract: SSR and Client Runtime

**Constitution**: 1.1.0 | **Authority**: [spec.md](../spec.md), [client-side interaction](../../../docs/agents/client-side-interaction.md)

## SSR and page ID responsibility

1. `renderToStaticMarkup`은 기본 접힘 및 `defaultOpen`을 초기 HTML에 반영하고 닫힌 콘텐츠를 보존한다. React 이벤트, hydration, browser globals에 의존하지 않는다.
2. Panel에 `id`가 없으면 `useId`와 아코디언용 prefix를 조합해 생성한다. 같은 React 렌더링 트리의 자동 생성값은 서로 구분하며 Header의 `aria-controls`는 해당 Panel ID를 참조한다. 유효하게 명시한 Panel ID는 그대로 사용한다.
3. 사용자 지정 및 자동 생성값을 포함해 페이지 전체 ID의 중복 방지는 콘텐츠 작성자 또는 해당 스크립트가 담당한다. Accordion은 페이지 전체 충돌 검사와 자동 수정을 제공하지 않는다. 이 책임은 초기 HTML과 표시 후 추가·변경에 모두 적용된다.
4. 지원 대상은 Hexo가 생성하는 페이지다. Hexo 외부에서 정적 렌더링한 조각을 다른 HTML과 조합하는 사용 방식은 지원 범위에 포함하지 않는다. Storybook은 자체 렌더된 문서 내 연결을 검증한다.

## Manager boundary

- `AccordionManager` 하나가 root 하나를 소유하고 constructor에서 `initialize`를 호출한다. Element, ID 또는 정확한 `data-component` selector만 허용하고 selector는 정확히 한 root를 찾아야 한다. `document`가 없는 환경에서 initialize는 안전하게 반환한다.
- 초기화 전 bootstrap 전체를 검증하고 정규화된 관계와 옵션을 저장한다. 등록 성공 후에만 사용한 bootstrap 속성을 제거한다. 실패하면 원본을 유지한다. 동일 root의 다중 manager 소유를 방지하고 오류를 보고한다.
- 동일 manager의 동일 root 초기화는 no-op이고 다른 root 초기화와 destroy 후 초기화는 오류다. destroy는 리스너, 관찰자, 타이머, 프레임, 전환 상태와 소유권을 정리하고 원래 bootstrap 및 필요한 초기 DOM을 복구한다. 새 manager는 재등록할 수 있다.
- 브라우저에서 class를 `window`에 명시적으로 노출한다. 기존 전역값이 호환되면 재사용하고 호환되지 않으면 경고 후 변경하지 않는다. 번들은 default 인스턴스를 생성하지 않는다. 실제 페이지 및 Storybook 소비자는 root별로 인스턴스를 생성하고 필요할 때 정리한다.
- 초기 문서에 있던 Item의 준비가 늦어져도 이미 선택한 그룹 상태를 되돌리지 않는다. 준비 전 입력은 무시될 수 있다. 동적으로 추가·제거되는 Item의 자동 관리 및 공개 상태 제어 API는 제공하지 않는다.

## State and accessibility

- 열기 직후 `aria-expanded`와 Panel 접근성 및 탭 진입을 열림 상태로 반영한다. 닫기 요청 시 Panel 내부 포커스를 가능할 때 Header로 이동시킨 후 즉시 접근성·새 포커스 진입을 차단한다. 접힘 애니메이션 동안 시각적 출력은 계속할 수 있다.
- 펼침 전환 중 패널 내부의 포커스 가능한 조작 요소는 키보드 포커스를 받을 수 있고, 포커스 이동만으로 전환을 변경하거나 중단하지 않는다. WCAG 2.2 AA 포커스 가림 기준 2.4.11은 평가하지 않으며 2.2 AA 전체 적합 여부는 미확인으로 기록한다.
- 전환은 기본 200ms `ease-out`이고 CSS 변수의 유효 설정을 따른다. 0/무효 시간, 실행 불가, reduced motion은 즉시 완료한다. 도중 재입력은 이전 완료를 무효화하고 마지막 요청을 반영한다. 펼침 중 콘텐츠 높이가 바뀌면 목표를 갱신한다.
- 전환 중 reduced motion이 활성화되거나 bfcache 복원 시 현재 전환을 즉시 마무리하고 마지막 요청 상태를 유지한다. 화면 상태와 아이콘, `aria-expanded`를 일치시키고 기본값을 다시 적용하지 않는다.
- 즉시 완료가 필요한 경우 관련 이벤트 처리 중 전환을 중단하고 마지막 열림·접근성 상태를 확정한다. 전환 완료 이벤트나 타이머를 기다리지 않으며, 시각적 결과는 변경이 반영되는 다음 렌더링 기회에서 판정한다. 실제 화면 출력까지의 경과 시간은 보장하지 않는다.
- 접힌 DOM과 폼의 현재 상태를 보존하며 폼을 비활성화하거나 자동 유효성 검사·열기를 하지 않는다. 인쇄에서 Accordion 소유 숨김만 해제하고 저자의 별도 숨김은 보존한다.

## Required evidence

구조 오류·초기 HTML·자동 및 명시적 ID의 연결, 단일/다중/독립 그룹, 중복 소유와 destroy, 지연 준비, 키보드·포커스, fieldset/inert, 빠른 반복, 크기 변경·reduced motion·bfcache, 인쇄 및 320px 레이아웃을 unit과 실제 브라우저에 적합하게 나누어 검증한다. Storybook play는 운영 manager를 사용하며 세 Playwright 엔진에서 실행한다. 크기·외형·레이아웃, 기본 테마 대비 및 강제 색상 조건도 세 엔진에서 각각 확인하며 재현 불가 항목은 엔진과 이유를 미검증으로 기록한다. SSR과 구성 오류는 별도 자동 테스트로 확인하고 실제 브라우저 제품·스크린 리더의 결과를 엔진 결과와 구분한다.
