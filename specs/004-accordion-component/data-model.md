# Data Model: Accordion

**Constitution**: 1.1.0 | **Source**: [spec.md](./spec.md)

## 구조와 유효성

| Entity | 설정 및 관계 | 검증 |
| --- | --- | --- |
| Accordion | Item과 Group의 상위 root; `size`, `variant`, `headingLevel`, `icon`, `className`, `id` | 유효한 Item이 적어도 하나; 그룹과 독립 Item을 혼합 가능 |
| Group | 한 Accordion에 속하는 Item의 순서 있는 집합; `multiple=false` 기본 | 비어 있거나 중첩 Group 불가; 단일 열림 그룹에서 초기 열린 Item 둘 이상 오류 |
| Item | 한 Group 또는 Accordion에 속함; `defaultOpen=false` 기본 | Header 하나 다음 Panel 하나만 허용 |
| Header | Item의 네이티브 버튼; 콘텐츠, `icon`, `className`, `id` | 지정된 headingLevel이 있으면 heading 내부 버튼; 접근 가능한 이름은 콘텐츠 작성자 책임 |
| Panel | Item의 콘텐츠; `className`, 선택적 `id` | Panel 자체는 필수이나 빈 콘텐츠 허용; 직접 자식의 중첩 Accordion은 오류 |

구조 자식 배열을 펼친 후 boolean·null·undefined는 무시한다. 구조 위치의 숫자·문자열·Fragment 또는 허용되지 않는 부모/래퍼는 오류다. 직접 지정된 모든 구조 ID는 빈 문자열과 ASCII 공백을 허용하지 않는다. 유효한 사용자 ID는 변경하지 않는다. 자동 생성 ID는 `useId`와 아코디언용 prefix를 조합하며, 자동 생성값을 포함한 페이지 내 ID 중복 방지는 작성자 또는 해당 스크립트의 책임이다.

## 초기 상태와 런타임 상태

- SSR은 `defaultOpen`에 맞게 `aria-expanded`, Panel 접근성·표시와 연결 관계를 출력한다. 접힌 Panel도 DOM에 존재한다.
- manager는 root별 Item 참조, 독립/그룹 관계, 정규화된 옵션, 논리적 열림 상태, 진행 중 전환과 소유 리소스를 보유한다. bootstrap 속성은 등록 성공 후 제거하고 상태 저장에 사용하지 않는다.
- 하나의 단일 열림 Group에서 열린 Item은 최대 하나이며 `multiple=true`인 Group과 독립 Item은 서로 간섭하지 않는다. 숨겨진 Item도 그룹 상태의 일부다.
- 전환 상태는 안정된 열림/닫힘과 펼침/접힘 중 상태를 갖는다. 마지막 요청이 우선하며 이전 완료 콜백은 무효화한다. 높이 변경 시 펼침 목표를 갱신한다.
- 닫기 요청은 Panel 내부 포커스를 Header로 돌린 후 접근성·포커스 진입을 즉시 제한한다. 열기 요청은 접근성을 즉시 복구한다. 저자가 지정한 숨김과 포커스 제한은 변경하지 않는다.
- `pageshow` bfcache 복원 및 reduced-motion 활성화 시 진행 전환을 종료하고 마지막 상태를 유지한다. `defaultOpen`은 재적용하지 않는다.

## 수명주기

`미등록 → 검증 중 → 등록 → destroy 후 종료`로 이동한다. 실패 시 bootstrap 계약 전체를 유지한다. 동일 root의 중복 소유는 오류, 같은 manager의 동일 root 재초기화는 no-op, 다른 root 재초기화 및 destroy 후 재초기화는 오류다. destroy는 리스너·관찰자·타이머·소유권을 정리하고 제거했던 원래 bootstrap 속성과 필요한 초기 DOM 상태를 복구한다.

## Storybook 예제 규칙

각 Accordion 예제는 최소 두 Item, 각 표시 Group은 최소 두 Item, 독립 Item을 보여주는 예제는 Group 밖 최소 두 Item을 가진다. 이 제한은 컴포넌트의 유효 구조 규칙이 아니다.
