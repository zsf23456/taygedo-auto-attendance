import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('scheduled attendance time', () => {
  it('keeps GitHub Actions attendance manual-only in this fork', () => {
    const workflow = readFileSync('.github/workflows/attendance.yml', 'utf8')

    // 定时签到已迁移到 Cloudflare Workers，GitHub Actions 只保留手动触发，
    // 避免两个定时任务重复签到。
    expect(workflow).toContain('workflow_dispatch:')
    expect(workflow).not.toContain('schedule:')
    expect(workflow).not.toContain('cron:')
  })

  it('runs Cloudflare Worker cron at 02:00 Asia/Shanghai', () => {
    const wrangler = readFileSync('wrangler.jsonc', 'utf8')

    expect(wrangler).toContain('"crons": ["0 18 * * *"]')
  })

  it('passes non-secret coin task variables into the attendance action', () => {
    const workflow = readFileSync('.github/workflows/attendance.yml', 'utf8')

    expect(workflow).toContain('TAYGEDO_COIN_TASKS: ${{ vars.TAYGEDO_COIN_TASKS }}')
    expect(workflow).toContain('TAYGEDO_SHARE_PLATFORM: ${{ vars.TAYGEDO_SHARE_PLATFORM }}')
  })

  it('disables CI and Docker workflows in downstream forks', () => {
    const ciWorkflow = readFileSync('.github/workflows/ci.yml', 'utf8')
    const dockerWorkflow = readFileSync('.github/workflows/docker.yml', 'utf8')

    expect(ciWorkflow).toContain("if: github.repository == 'zzstar101/taygedo-auto-attendance'")
    expect(dockerWorkflow).toContain("if: github.repository == 'zzstar101/taygedo-auto-attendance'")
  })

  it('runs the test suite on Windows as well as Linux', () => {
    const ciWorkflow = readFileSync('.github/workflows/ci.yml', 'utf8')

    expect(ciWorkflow).toContain('runs-on: ubuntu-latest')
    expect(ciWorkflow).toContain('runs-on: windows-latest')
  })

  it('runs Windows smoke tests only after the Windows verify job', () => {
    const ciWorkflow = readFileSync('.github/workflows/ci.yml', 'utf8')

    expect(ciWorkflow).toContain('smoke-windows:')
    expect(ciWorkflow).toContain('needs: verify-windows')
    expect(ciWorkflow).toContain('name: Cloudflare Worker build smoke test')
    expect(ciWorkflow).toContain('name: Cloud function build smoke test')
    // 打包走 bsdtar 回退 + 校验 ZIP 里带着入口，光 build 覆盖不到这一段
    expect(ciWorkflow).toContain('name: Cloud function pack smoke test')
    expect(ciWorkflow).toContain('dist/cloud-function.zip')
    expect(ciWorkflow).toContain("./index.js")
  })

  it('does not need a keepalive job without a scheduled attendance workflow', () => {
    const workflow = readFileSync('.github/workflows/attendance.yml', 'utf8')

    expect(workflow).not.toContain('workflow-keepalive:')
    expect(workflow).not.toContain('gh-workflow-keepalive')
  })

  it('syncs upstream automatically on a schedule', () => {
    const workflow = readFileSync('.github/workflows/sync-upstream.yml', 'utf8')

    expect(workflow).toContain('zzstar101/taygedo-auto-attendance')
    expect(workflow).toContain('schedule:')
    expect(workflow).toContain('workflow_dispatch:')
  })
})
