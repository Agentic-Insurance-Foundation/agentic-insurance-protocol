Output aip-sandbox-quote.mp4
Output aip-sandbox-quote.gif
Set Shell zsh
Set FontSize 15
Set Width 1440
Set Height 1080
Set Padding 24
Set TypingSpeed 25ms
Set Theme "Builtin Light"
Hide
Type `D=$(mktemp -d /tmp/aip-demo-XXXX) && cp CLAUDE.md mcp.json $D && cd $D && clear && env -u CLAUDE_CODE_CHILD_SESSION claude --mcp-config mcp.json --strict-mcp-config --allowedTools 'mcp__aip-registry__get_country_rules,mcp__aip-registry__verify_licence,mcp__example-pets__get_quote,Skill,Read,Glob,Grep'`
Enter
Sleep 5s
Down
Enter
Sleep 6s
Show
Sleep 1s
Type "Hi! I'd like pet insurance for my cat Miso, a female European shorthair, born 1 April 2023, spayed, indoor only, not insured today. We live in Lyon, 69003, France. Can you get me a quote from Example Pets (pets.sandbox.agenticinsuranceprotocol.org)?"
Sleep 1s
Enter
Wait+Screen@300s /requests your input/
Sleep 4s
Screenshot form.png
Space
Sleep 1500ms
Down
Sleep 800ms
Enter
Wait+Screen@300s /Essentiel 90/
Sleep 25s
Screenshot offers.png
Sleep 3s
