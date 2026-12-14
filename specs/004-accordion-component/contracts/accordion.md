# Contract: Accordion Composition and Presentation

**Constitution**: 1.1.0 | **Authority**: [spec.md](../spec.md), 특히 3–6절. 이 문서는 명세를 축약하며 세부 요구사항을 대체하지 않는다.

## Public composition

```tsx
<Accordion size="medium" variant="divided">
  <Accordion.Group>
    <Accordion.Item defaultOpen>
      <Accordion.Header>Question one</Accordion.Header>
      <Accordion.Panel>Answer one</Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>Question two</Accordion.Header>
      <Accordion.Panel>Answer two</Accordion.Panel>
    </Accordion.Item>
  </Accordion.Group>
  <Accordion.Item>
    <Accordion.Header>Independent one</Accordion.Header>
    <Accordion.Panel>Independent answer one</Accordion.Panel>
  </Accordion.Item>
  <Accordion.Item>
    <Accordion.Header>Independent two</Accordion.Header>
    <Accordion.Panel>Independent answer two</Accordion.Panel>
  </Accordion.Item>
</Accordion>
```

Accordion은 Group 또는 독립 Item, Group은 Item, Item은 Header 다음 Panel을 직접 포함한다. 배열은 허용한다. 잘못된 부모, 비어 있는 Accordion/Group, 누락·중복·역순 Header/Panel, 구조 위치의 문자열·숫자 및 허용되지 않는 래퍼는 빌드 오류다. boolean·null·undefined는 구조 자식 수에서 제외한다. Panel 직접 자식의 Accordion도 오류이며 다른 콘텐츠를 통한 중첩 방지는 작성자 책임이다. 실제 API는 한 Item도 허용한다.

## Props

| 대상 | 공개 설정과 기본값 |
| --- | --- |
| Accordion | `children`, `id?`, `className?`, `size?: "small" \| "medium" \| "large"` = `medium`, `variant?: "divided" \| "outlined" \| "filled"` = `divided`, `headingLevel?: HeadingProps["level"]`, `icon?: IconName \| false` = `FiChevronDown` |
| Group | `children`, `id?`, `className?`, `multiple?: boolean` = `false` |
| Item | `children`, `id?`, `className?`, `defaultOpen?: boolean` = `false` |
| Header | `children: ReactNode`, `id?`, `className?`, `icon?: IconName \| false`; 생략하면 root 설정 사용 |
| Panel | `children`, `id?`, `className?`; 빈 콘텐츠 허용 |

직접 지정 ID의 빈 문자열 또는 ASCII 공백은 오류다. 자동 Panel ID 생성과 페이지 내 중복 관리 책임은 [SSR 계약](./runtime-and-rendering.md)을 따른다. 헤더의 `id`와 `className`은 heading 유무에 관계없이 button에 적용한다. 제목 수준을 생략하면 heading wrapper를 두지 않는다. 헤더 콘텐츠의 유효한 중첩, 비상호작용 콘텐츠와 접근 가능한 이름은 작성자가 제공한다. Panel에 자동 `role="region"`을 부여하지 않는다.

## Interaction and appearance

Header 전체가 `<button type="button">`이며 `aria-expanded`, 실제 Panel ID를 가리키는 `aria-controls`를 가진다. 독립 항목과 그룹 간 상태는 격리되고 단일 열림 그룹은 전체를 닫을 수 있다. 방향키는 같은 Accordion의 현재 포커스 가능한 Header를 순환하고 Home/End는 처음/끝으로 이동한다. Ctrl, Alt, Meta 또는 Shift가 눌린 경우 탐색과 기본 동작 차단을 하지 않는다. 조합키 없는 해당 탐색 키는 이동 대상이 없어도 기본 동작을 차단한다.

크기와 외형, 텍스트·테두리·배경·hover·focus 토큰, 최소 높이, 아이콘 우선순위, 너비 및 인쇄 규칙은 명세 4.4–4.6절을 따른다. 뷰포트 320 CSS px 이상에서 긴 Header와 9개 크기·외형 조합을 검증하고 명세상 허용된 개별 대형 콘텐츠의 넘침은 구분한다. 작성자가 별도로 숨긴 그룹·항목·Panel과 콘텐츠의 숨김은 인쇄 시 유지한다.

긴 콘텐츠, 이미지 로드 또는 너비 변경 시 마지막 전환과 관련 레이아웃 변경이 반영된 뒤 열린 Panel은 콘텐츠에 필요한 높이를 확보하고 Accordion 자체가 세로로 잘라내거나 내부 스크롤을 만들지 않는다. 마지막 요청이 닫힘이면 Panel은 접히고, 어느 경우든 Header 접근성 상태는 마지막 요청과 일치한다. 본문 이미지와 긴 문자열의 가로 넘침은 작성자의 콘텐츠 책임에 따라 허용한다.

기본 light/dark 테마에서 헤더의 일반 텍스트는 실제 배경과 4.5:1 이상, WCAG의 큰 텍스트 기준에 해당하면 3:1 이상이어야 하며 기본·hover·focus 상태를 고려한다. 포커스 표시와 인접 색상은 3:1 이상이어야 하고, 필요한 다른 비텍스트 시각 정보는 해당 WCAG AA 대비 기준을 따른다. 작성자가 별도로 지정한 콘텐츠·아이콘·스타일은 작성자의 접근성 책임을 따른다.

강제 색상 모드에서는 시스템 색상 설정을 존중하고 헤더 콘텐츠, 표시되는 아이콘과 2px 포커스 외곽선을 식별할 수 있어야 한다. 숨기도록 설정된 아이콘은 표시하지 않는다.

## Storybook acceptance

각 스토리에서 렌더하는 각 Accordion에 유효한 Header–Panel 쌍을 최소 두 개 표시한다. Group을 표시하면 각 Group 안에 최소 두 쌍, 독립 항목을 표시하면 Group 밖에 최소 두 쌍을 둔다. 조합 예제도 각각 적용한다. 각 연결의 유효성과 사용자 흐름을 확인하며, 단일 Item 유효성과 오류 경계는 별도 unit test에서 검증한다.

크기·외형·레이아웃, 기본 테마 대비 및 강제 색상 모드의 표시 조건은 Chromium, Firefox, WebKit에서 각각 확인한다. 엔진에서 재현할 수 없는 조건은 해당 엔진과 이유를 미검증으로 기록하고 통과로 처리하지 않는다.
