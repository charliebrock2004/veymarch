# Proposed licence (not in force)

**No licence has been granted yet.** This file is a proposal for the copyright owner to review. Until a `LICENSE` file is added by the owner, all rights are reserved, even though the source may be visible.

## Recommendation: MIT

| | MIT | Apache-2.0 |
| --- | --- | --- |
| What users may do | Use, copy, modify, sell, sublicense | Same |
| What users must do | Keep the copyright and licence notice | Keep notices, state changes to files, include NOTICE file if any |
| Explicit patent grant | No | Yes, with patent-retaliation clause |
| Typical in | Unity, MonoGame, most .NET game libraries | Larger corporate and foundation projects |
| Friction for game studios | Lowest | Low; some legal teams prefer it for the patent grant |

MIT is recommended because the target users (indie and studio game developers, often shipping closed-source games on consoles and app stores) are most familiar with it, it imposes the fewest obligations, and it matches the licences of the libraries this ecosystem already uses. Apache-2.0 is an equally valid OSI-approved choice if the owner wants an explicit patent licence; switch the text below if so.

Both are OSI-approved, which the Claude for Open Source programme requires of at least one project the applicant maintains or contributes to.

## Implications for the owner

- Anyone may use the toolkit in commercial, closed-source games without paying or asking.
- The owner keeps the copyright and may still use the same code in Veyrmarch, under any terms.
- The licence covers only the `toolkit/` code. It does **not** license Veyrmarch, its game code, assets, music, designs or the PeakSwift business. Nothing outside `toolkit/` is proposed for release.
- Once code is published under MIT, that grant cannot be withdrawn for copies already distributed.

## Ownership notes for the owner to confirm

- All toolkit code was written in this repository for this purpose, derived from Veyrmarch's own C# simulation code. Veyrmarch's history shows commits from the owner's accounts and from AI coding assistants (Claude, Devin) working for the owner; the owner should confirm that no other person contributed code that ended up in the extracted parts.
- No third-party code, assets, fonts or audio are included in `toolkit/`. The only build-time dependencies are Microsoft's .NET SDK and, for tests only, xUnit (Apache-2.0), Microsoft.NET.Test.Sdk (MIT) and coverlet (MIT); none are redistributed in the packages.

## Text to use once approved

```
MIT License

Copyright (c) 2026 <copyright holder name>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

When approved: save that text as `LICENSE`, set `<PackageLicenseExpression>MIT</PackageLicenseExpression>` in `Directory.Build.props`, remove the "no rights granted" notes from `README.md` and `CONTRIBUTING.md`, and delete this file.
