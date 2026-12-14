import { useState } from 'react'
import { ArrowUpRight, Monitor, Smartphone } from 'lucide-react'
import outfit from '../src/assets/outfit-license.txt?url'
import space from './assets/spacegrotesk.txt?url'
import bodoni from './assets/bodonimoda.txt?url'
import pixel from './assets/pressstart2p.txt?url'
import './gallery.css'

const previews = import.meta.glob<string>('./preview/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
})
const studies = [
  {
    id: 'orbit',
    letter: 'A',
    name: 'Little Orbit',
    title: '微缩星球',
    note: '保留版。跟着小火箭飞过森林和晶菇星。',
  },
  {
    id: 'flight',
    letter: 'D',
    name: 'Deep Field',
    title: '深空航行',
    note: '右下角切换日出、日食与极光。左下角开启配乐。',
  },
  {
    id: 'folio',
    letter: 'E',
    name: 'Form Index',
    title: '雕塑图录',
    note: '点雕塑切换展品，在作品索引展开项目。',
  },
  {
    id: 'dusk',
    letter: 'F',
    name: 'Afterglow',
    title: '黄昏天文台',
    note: '点选菜单，或用方向键和回车键探索。',
  },
]
const routes = [
  {
    id: 'flight',
    letter: 'D1',
    name: 'Dawn',
    title: '地球日出',
    note: '沿地中海上空的晨昏线起飞，低角度穿过行星环。',
  },
  {
    id: 'flight-eclipse',
    letter: 'D2',
    name: 'Eclipse',
    title: '日食余晖',
    note: '迎着金色日冕转向，与舷外的宇航员打个招呼。',
  },
  {
    id: 'flight-polar',
    letter: 'D3',
    name: 'Aurora',
    title: '极夜巡航',
    note: '沿极光向高处倾斜，俯瞰冰蓝色风暴和星环。',
  },
]
const comparing = new URLSearchParams(location.search).get('view') === 'paths'
function destination(id: string) {
  if (id === 'orbit') return '/'
  if (id.startsWith('flight-')) return '?view=flight&route=' + id.slice(7)
  return '?view=' + id
}

export default function Gallery() {
  const [mobile, setMobile] = useState(false)
  return (
    <main className="gallery" lang="zh-CN">
      <div className="gallery-top">
        <h1>
          {comparing ? 'Deep Field' : 'Kuki Song'} <span>/</span> {comparing ? '三条航线' : '设计对照'}
        </h1>
        <div role="group" aria-label="预览尺寸">
          <button aria-pressed={!mobile} onClick={() => setMobile(false)}>
            <Monitor />
            桌面
          </button>
          <button aria-pressed={mobile} onClick={() => setMobile(true)}>
            <Smartphone />
            手机
          </button>
        </div>
      </div>
      <a className="gallery-switch" href={comparing ? '/studies/' : '?view=paths'}>
        {comparing ? '全部设计' : 'D 版 · 三条航线对照'} <ArrowUpRight />
      </a>
      <div data-routes={comparing || undefined} className={mobile ? 'study-list phones' : 'study-list'}>
        {(comparing ? routes : studies).map(({ id, letter, name, title, note }) => (
          <a key={id} href={destination(id)} aria-label={letter + ' · ' + title + '，打开交互版'}>
            <div className="capture">
              <img
                src={previews['./preview/' + id + (mobile ? '-phone' : '') + '.webp']}
                alt=""
                width={mobile ? 390 : 900}
                height={mobile ? 844 : 563}
              />
            </div>
            <div className="caption">
              <span>{letter}</span>
              <div>
                <h2>
                  {title} <em>{name}</em>
                </h2>
                <p>{note}</p>
              </div>
              <ArrowUpRight />
            </div>
          </a>
        ))}
      </div>
      <details className="credits">
        <summary>素材与字体许可</summary>
        <p>
          地球影像来自 NASA Earth Observatory 的{' '}
          <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">
            Blue Marble（Reto Stöckli）
          </a>{' '}
          与 <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Black Marble</a>
          。
        </p>
        <p>
          D 版银河全景由 <a href="https://www.eso.org/public/images/eso0932a/">ESO/S. Brunier</a>{' '}
          的原图裁切调色，按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> 使用。
          云层来自{' '}
          <a href="https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/">
            NASA Blue Marble
          </a>
          。<a href="https://svs.gsfc.nasa.gov/4720/">月面</a>来自 NASA’s Scientific Visualization Studio。
          <a href="https://svs.gsfc.nasa.gov/12021/">风暴带</a>来自 NASA’s Goddard Space Flight Center / Space
          Telescope Science Institute。
        </p>
        <p>微缩星球和雕塑用 Blender 渲染，天文台插画由 ImageGen 生成。配乐《Far Beacon》由程序合成。</p>
        <p>
          字体许可 <a href={outfit}>Outfit</a> · <a href={space}>Space Grotesk</a> ·{' '}
          <a href={bodoni}>Bodoni Moda</a> · <a href={pixel}>Press Start 2P</a>
        </p>
      </details>
    </main>
  )
}
