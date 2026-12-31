# 제이플음악노트 (J'PLE Music Note)

곡을 넣으면 파트별로 나누고, 코드·멜로디·기타 TAB 악보로 받아 적는 앱이에요. https://jpleworship.github.io/jplemusicnote/

- 계산은 모두 브라우저 안에서 해요(js/worker.js). 분리: htdemucs_6s, 채보: basic-pitch, 악보: VexFlow.
- 넣은 곡은 각자 기기 안에만 저장돼요. **이 저장소에는 곡 파일을 올리지 마세요.**
- 앱을 고친 뒤에는 `sw.js`의 버전 글자도 바꿔야 새 버전이 받아져요.
- 예시 곡과 글꼴의 출처는 `licenses` 폴더에 있어요.

느리게 재생은 Signalsmith Stretch(MIT)를 씁니다.

드럼 채보 AI는 BabySlakh(CC BY 4.0) 자료로 직접 학습했습니다. 새 버전을 올릴 때는 `python3 tools/release.py 버전`을 먼저 실행합니다.

샘플 곡 '거룩 거룩 거룩'은 J. B. Dykes(1861)의 저작권 만료 곡을 직접 편곡하고 GeneralUser GS 음원으로 연주한 것입니다.
