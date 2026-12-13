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
    note: '滚动控制镜头。点左下角开启原创配乐。',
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
export default function Gallery() {
  const [mobile, setMobile] = useState(false)
  return (
    <main className="gallery" lang="zh-CN">
      <div className="gallery-top">
        <h1>
          Kuki Song <span>/</span> 设计对照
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
      <div className={mobile ? 'study-list phones' : 'study-list'}>
        {studies.map(({ id, letter, name, title, note }) => (
          <a
            key={id}
            href={id === 'orbit' ? '/' : '?view=' + id}
            aria-label={letter + ' · ' + title + '，打开交互版'}
          >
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
          星图采用 <a href="https://svs.gsfc.nasa.gov/4851/">Deep Star Maps 2020</a>。NASA/Goddard Space
          Flight Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC.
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
