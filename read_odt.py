import zipfile
import xml.etree.ElementTree as ET

def extract_text_from_odt(file_path):
    try:
        with zipfile.ZipFile(file_path, 'r') as z:
            content = z.read('content.xml')
        root = ET.fromstring(content)
        text = []
        for elem in root.iter():
            if elem.tag.endswith('p') or elem.tag.endswith('h'):
                t = "".join(elem.itertext())
                if t: text.append(t)
        return '\n'.join(text)
    except Exception as e:
        return str(e)

print(extract_text_from_odt(r"c:\Users\jamal\Downloads\AgoraWeb-master\Agora' text book.odt"))
