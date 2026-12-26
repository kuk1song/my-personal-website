import { useState } from 'react'
import { ArrowUpRight, Monitor, Smartphone } from 'lucide-react'
import outfit from '../src/assets/outfit-license.txt?url'
import space from './assets/spacegrotesk.txt?url'
import bodoni from './assets/bodonimoda.txt?url'
import pixel from './assets/pressstart2p.txt?url'
import manrope from './flight/fonts/manrope.txt?url'
import newsreader from './flight/fonts/newsreader.txt?url'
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
    note: '沿晨昏线起飞，在星环前向金色探测器发送信号。',
  },
  {
    id: 'flight-eclipse',
    letter: 'D2',
    name: 'Eclipse',
    title: '日食余晖',
    note: '从日冕下反向绕行，暖色衬线标题，保留空旷的星际空间。',
  },
  {
    id: 'flight-polar',
    letter: 'D3',
    name: 'Aurora',
    title: '极夜巡航',
    note: '随极光倾转，掠过展开太阳翼的卫星和冰蓝色风暴。',
  },
]
const films = [
  {
    id: 'film-dawn',
    letter: 'D1',
    name: 'Contact',
    title: '舷窗之外',
    note: '两下敲击，跟随宇航员的信号驶入晨光。',
  },
  {
    id: 'film-eclipse',
    letter: 'D2',
    name: 'Reach',
    title: '伸手之间',
    note: '接过日出中的邀请，反向绕过日冕与星环。',
  },
  {
    id: 'film-polar',
    letter: 'D3',
    name: 'Nightfall',
    title: '极夜同行',
    note: '从面罩上的极光倒影，飞往冰蓝色风暴。',
  },
]
const view = new URLSearchParams(location.search).get('view')
const cinema = view === 'cinema'
const comparing = view === 'paths' || cinema
function destination(id: string) {
  if (id.startsWith('film-')) return '?view=flight&cut=film&route=' + id.slice(5)
  if (id === 'orbit') return '/'
  if (id.startsWith('flight-')) return '?view=flight&route=' + id.slice(7)
  return '?view=' + id
}

const phases = cinema ? ['home', 'ship', 'rocks', 'orbit'] : ['home', 'about', 'station', 'work']
const initialPhase = comparing ? phases.indexOf(new URLSearchParams(location.search).get('at')) : 0
export default function Gallery() {
  const [phase, setPhase] = useState(Math.max(0, initialPhase))
  function jump(id: number) {
    const url = new URL(location.href)
    if (id) url.searchParams.set('at', phases[id])
    else url.searchParams.delete('at')
    history.replaceState(history.state, '', url)
    setPhase(id)
  }

  const [mobile, setMobile] = useState(false)
  return (
    <main className="gallery" lang="zh-CN">
      <div className="gallery-top">
        <h1>
          {comparing ? 'Deep Field' : 'Kuki Song'} <span>/</span>{' '}
          {cinema ? '电影版' : comparing ? '三条航线' : '设计对照'}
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
      <div className="gallery-nav">
        <a className="gallery-switch" href={comparing ? '/studies/' : '?view=paths'}>
          {comparing ? '全部设计' : 'D 版 · 三条航线对照'} <ArrowUpRight />
        </a>
        <a className="afterlight-switch" href="?view=afterlight">
          Afterlight <ArrowUpRight />
        </a>
        <a className="rescue-switch" href="?view=rescue">
          轨道救援 · 3D <ArrowUpRight />
        </a>
        <a className="cinema-switch" href={cinema ? '?view=paths' : '?view=cinema'}>
          {cinema ? 'D 版原航线' : 'D 版 · 电影版'} <ArrowUpRight />
        </a>
        {comparing && (
          <div role="group" aria-label="航程位置" className="phase-picker">
            {(cinema ? ['开场', '飞船', '陨石', '星环'] : ['起飞', '星环', '抵达', '作品']).map((name, i) => (
              <button key={name} onClick={() => jump(i)} aria-pressed={i === phase}>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div data-routes={comparing || undefined} className={mobile ? 'study-list phones' : 'study-list'}>
        {(cinema ? films : comparing ? routes : studies).map(({ id, letter, name, title, note }) => (
          <a
            key={id}
            href={destination(id) + (phase ? (cinema ? '&shot=' : '#') + phases[phase] : '')}
            aria-label={letter + ' · ' + title + '，打开交互版'}
          >
            <div className="capture">
              <img
                src={
                  previews[
                    './preview/' +
                      id +
                      (phase ? '-' + phases[phase] : '') +
                      (mobile ? '-phone' : '') +
                      '.webp'
                  ]
                }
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
      {cinema && (
        <p className="directions">
          点击画面进入航线。选 Follow me 开始约 35
          秒的有声飞行，或直接滚动静音探索。途中可以随时滑动接管，在星球旁横向拖动绕行。
        </p>
      )}
      {comparing && !cinema && (
        <p className="directions">
          进入后，左下角开启随航程变化的音乐，右上角可切换为「仅标题」或「纯景」。轻触画面或按 Esc 恢复。
        </p>
      )}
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
        <p>
          项目星球借用了 NASA/JPL 与 Caltech 提供的
          <a href="https://science.nasa.gov/3d-resources/mars/">火星地表影像</a>。
        </p>
        <p>
          微缩星球、深空探测器和雕塑用 Blender 渲染，天文台插画由 ImageGen 生成。配乐《Transit》和《Far
          Beacon》由程序合成。
        </p>
        <p>
          字体许可 <a href={manrope}>Manrope</a> · <a href={newsreader}>Newsreader</a> ·{' '}
          <a href={outfit}>Outfit</a> · <a href={space}>Space Grotesk</a> · <a href={bodoni}>Bodoni Moda</a> ·{' '}
          <a href={pixel}>Press Start 2P</a>
        </p>
      </details>
    </main>
  )
}
