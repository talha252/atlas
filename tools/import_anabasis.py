"""Extract Book I from the Perseus Marchant and Brownson TEI editions.

Download the two source XML files listed in research/ANABASIS.md first.
This script is offline; no other book or research collection is imported.
"""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

N = {'t': 'http://www.tei-c.org/ns/1.0'}
TAG = '{' + N['t'] + '}'


def reading(element):
    tag = element.tag.removeprefix(TAG)
    if tag == 'note':
        return ''
    if tag == 'milestone' and element.get('unit') == 'para':
        return ' '
    if tag == 'choice':
        return reading(element.find('t:corr', N))
    result = (element.text or '') + ''.join(
        reading(child) + (child.tail or '') for child in element
    )
    if tag == 'add':
        return '⟨' + result + '⟩'
    if tag == 'del':
        return '[' + result + ']'
    return result


def extract(path):
    root = ET.parse(path).getroot()
    book = root.find('.//t:div[@subtype="book"][@n="1"]', N)
    if book is None:
        raise ValueError('Book I not found')
    return {
        f"1.{chapter.get('n')}.{section.get('n')}":
        ' '.join(reading(section).split())
        for chapter in book.findall('t:div[@subtype="chapter"]', N)
        for section in chapter.findall('t:div[@subtype="section"]', N)
    }


def main():
    greek, english = map(extract, sys.argv[1:3])
    if list(greek) != list(english) or len(greek) != 205:
        raise ValueError('Book I section alignment changed')
    output = [{'ref': ref, 'greek': greek[ref], 'english': english[ref]} for ref in greek]
    Path('content/anabasis-book1.json').write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


if __name__ == '__main__':
    main()
