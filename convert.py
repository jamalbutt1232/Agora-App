import read_odt
text = read_odt.extract_text_from_odt(r"c:\Users\jamal\Downloads\AgoraWeb-master\Agora' text book.odt")
with open('odt_content.txt', 'w', encoding='utf-8') as f:
    f.write(text)
