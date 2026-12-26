# 갤러리 자료 관리

[프로젝트 소개](../README.md) · [2020년 원본 페이지 소스](https://github.com/HanChangHun/ajou-industrial-mathematics/blob/f311916f24af1d28f7ecc3d5fd4ee2c4f966780f/index.html)

## 페이지와 파일의 대응 관계

GitHub Pages는 [설정 파일](../_config.yml)에 따라 [갤러리 정의](../_galleries/)와 [결과 이미지](../_results/)를 배포한다. 각 갤러리의 `permalink`는 기존 페이지 주소를 유지하고, `folder`와 `prefix`는 이미지 경로를 결정한다.

| 페이지 | 내용 | 저장소의 PNG 경로 | 표시 순서 |
| --- | --- | --- | --- |
| `1.html` | 머리 | `_results/joint1/result_{id}.png` | `numeric` |
| `2.html`~`16.html` | 목과 척추, 양팔과 양다리의 관절 | `_results/joint{번호}/result_{id}.png` | `legacy` |
| `18.html` | 종합 결과 | `_results/total/total_result_{id}.png` | `numeric` |

원본에는 `17.html`이 없다. `2.html`의 목(`Neck`)과 `16.html`의 목 2(`Neck2`)는 별도 분류다. 이미지 공개 주소는 저장소 경로에서 `_results/`를 뺀 형태다.

## 순서와 링크 보존

[표시 순서표](../_data/orders.yml)의 값은 파일명에 쓰이는 0부터 99까지의 번호다. `numeric`은 번호순이고, `legacy`는 원본 HTML에 맞춰 10과 11, 15와 16의 순서를 각각 바꾼다.

예를 들어 [오른쪽 손목](../_galleries/05-right-wrist.html)의 `5.html#result-12`는 열두 번째 위치다. `legacy`의 열두 번째 값은 10이므로 [result_10.png](../_results/joint5/result_10.png)가 열린다. 파일명을 다시 정렬하면 같은 주소에 다른 결과가 표시된다.

## 변경 후 확인

1. [첫 화면](https://hanchanghun.github.io/ajou-industrial-mathematics/)에서 부위별 페이지 16개와 종합 페이지가 열리는지 확인한다. 공통 화면은 [레이아웃](../_layouts/gallery.html)에서, 스타일과 탐색 동작은 [CSS](../assets/gallery.css)와 [JavaScript](../assets/gallery.js)에서 관리한다.
2. 각 페이지가 원래 순서대로 100개 경로를 가리키는지 확인한다. 여러 부위에서 같은 이미지가 나올 수 있으므로 내용이 같아도 각 분류의 경로를 유지한다.
3. 프로젝트 경로 `/ajou-industrial-mathematics/` 아래에서 결과 주소로 직접 접속한 뒤 방향키 이동과 원본 PNG 링크를 확인한다.
