import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../authentication/context/AuthContext'
import { useConfirm, type ConfirmOptions } from '../../../components/ui/use-confirm'
import { Badge, type BadgeVariant } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { EmptyState } from '../../../components/ui/empty-state'
import { Notice } from '../../../components/ui/notice'
import { PageHeader } from '../../../components/ui/page-header'
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs'
import {
  organizationMembershipApi,
  type JoinRequest,
  type OrganizationMember,
  type OrganizationMembership,
  type OrganizationMembershipService,
  type OrganizationRole,
} from '../api/organizationMembershipService'

interface AdminData {
  requests: JoinRequest[]
  members: OrganizationMember[]
}

type OrganizationTab = 'mine' | 'discover'

const ROLE_LABELS: Record<OrganizationRole, string> = {
  MEMBER: 'Member',
  ORGANIZER: 'Organizer',
  ORG_ADMIN: 'Org Admin',
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The request could not be completed.'
}

function isOrganizationRole(value: string): value is OrganizationRole {
  return value === 'MEMBER' || value === 'ORGANIZER' || value === 'ORG_ADMIN'
}

function statusLabel(organization: OrganizationMembership): string {
  if (organization.member) {
    return `Member · ${organization.role?.toLowerCase().replace('_', ' ') ?? 'member'}`
  }
  switch (organization.requestStatus) {
    case 'PENDING':
      return 'Pending'
    case 'APPROVED':
      return 'Approved'
    case 'REJECTED':
      return 'Rejected'
    default:
      return 'No request'
  }
}

function statusVariant(organization: OrganizationMembership): BadgeVariant {
  if (organization.member || organization.requestStatus === 'APPROVED') return 'success'
  if (organization.requestStatus === 'PENDING') return 'warning'
  return organization.requestStatus === 'REJECTED' ? 'destructive' : 'default'
}

export function OrganizationMembershipPage({
  service = organizationMembershipApi,
}: {
  service?: OrganizationMembershipService
}) {
  const userId = useAuth().user?.userId
  const [organizations, setOrganizations] = useState<OrganizationMembership[]>([])
  const [adminData, setAdminData] = useState<Record<string, AdminData>>({})
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState<OrganizationTab | null>(null)
  const { confirm, dialog } = useConfirm()

  const loadData = useCallback(async () => {
    const listedOrganizations = await service.listOrganizations()
    const managed = await Promise.all(
      listedOrganizations
        .filter((organization) => organization.role === 'ORG_ADMIN')
        .map(async (organization) => {
          const [requests, members] = await Promise.all([
            service.listPendingRequests(organization.id),
            service.listMembers(organization.id),
          ])
          return [organization.id, { requests, members }] as const
        }),
    )
    return { organizations: listedOrganizations, adminData: Object.fromEntries(managed) }
  }, [service])

  useEffect(() => {
    let active = true
    void loadData()
      .then((data) => {
        if (!active) return
        setOrganizations(data.organizations)
        setAdminData(data.adminData)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(errorMessage(cause))
        setOrganizations([])
        setAdminData({})
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [loadData, userId])

  async function runAction(key: string, success: string, action: () => Promise<void>, question?: ConfirmOptions) {
    if (question && !(await confirm(question))) return
    setBusyAction(key)
    setError(null)
    setAnnouncement(null)
    try {
      await action()
      const data = await loadData()
      setOrganizations(data.organizations)
      setAdminData(data.adminData)
      setAnnouncement(success)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusyAction(null)
    }
  }

  function changeJoinRequest(organization: OrganizationMembership) {
    if (organization.requestStatus === 'PENDING') {
      void runAction(
        `withdraw-${organization.id}`,
        `Your request to ${organization.name} was withdrawn.`,
        () => service.withdrawRequest(organization.id),
      )
    } else {
      void runAction(
        `request-${organization.id}`,
        `Your request to join ${organization.name} is pending.`,
        () => service.requestToJoin(organization.id),
      )
    }
  }

  function changeMemberRole(organization: OrganizationMembership, member: OrganizationMember, role: OrganizationRole) {
    const name = member.displayName ?? member.userId
    void runAction(
      `role-${organization.id}-${member.userId}`,
      'Member role updated.',
      () => service.changeRole(organization.id, member.userId, role),
      {
        title: 'Change role?',
        message: `Change ${name} from ${ROLE_LABELS[member.role]} to ${ROLE_LABELS[role]}?`,
        confirmLabel: 'Change role',
      },
    )
  }

  const mine = organizations.filter((organization) => organization.member)
  const others = organizations.filter((organization) => !organization.member)
  // Open on the user's own organizations when they have any, otherwise on the ones to discover.
  const tab: OrganizationTab = selectedTab ?? (mine.length > 0 ? 'mine' : 'discover')
  const shown = tab === 'mine' ? mine : others

  return (
    <main className="page">
      <PageHeader
        title="Organizations"
        lede="See the organizations you belong to, or discover others and ask to join."
      />

      {error && (
        <Notice tone="error">{error}</Notice>
      )}
      {announcement && (
        <Notice tone="success">{announcement}</Notice>
      )}
      {loading && <p role="status" className="meta mb-4">Loading organizations…</p>}

      <Tabs value={tab} onValueChange={(value) => setSelectedTab(value as OrganizationTab)} className="mb-4">
        <TabsList aria-label="Organization lists">
          <TabsTrigger value="mine">My organizations ({mine.length})</TabsTrigger>
          <TabsTrigger value="discover">Discover ({others.length})</TabsTrigger>
        </TabsList>
      </Tabs>

      <div role="tabpanel" aria-label={tab === 'mine' ? 'My organizations' : 'Discover'}>
      {!loading && shown.length === 0 && (
        <EmptyState title={tab === 'mine'
            ? 'You are not a member of any organization yet. Open Discover to find one.'
            : 'You are already a member of every organization.'} />
      )}
      <ul className="row-list">
        {shown.map((organization) => {
          const admin = adminData[organization.id]
          return (
            <li key={organization.id} className="panel">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2>{organization.name}</h2>
                  <p className="mt-1 text-muted-foreground">{organization.description}</p>
                  <p className="mt-3" aria-label={`${organization.name} membership status`}>
                    <Badge variant={statusVariant(organization)}>{statusLabel(organization)}</Badge>
                  </p>
                </div>
                {organization.member ? (
                  <Button
                    type="button"
                    disabled={loading || busyAction !== null}
                    onClick={() => void runAction(
                      `leave-${organization.id}`,
                      `You left ${organization.name}.`,
                      () => service.leaveOrganization(organization.id),
                      {
                        title: 'Leave organization?',
                        message: `Leave ${organization.name}? You lose your role and event-team assignments there, and must ask to join again.`,
                        confirmLabel: 'Leave organization',
                        cancelLabel: 'Stay',
                        destructive: true,
                      },
                    )}
                    variant="outline"
                  >
                    Leave organization
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={loading || busyAction !== null}
                    onClick={() => changeJoinRequest(organization)}
                  >
                    {organization.requestStatus === 'PENDING'
                      ? 'Withdraw request'
                      : organization.requestStatus === 'REJECTED'
                        ? 'Request to join again'
                        : 'Request to join'}
                  </Button>
                )}
              </div>

              {admin && (
                <div className="mt-5 grid gap-6 border-t border-border pt-5 md:grid-cols-2">
                  <section aria-label={`${organization.name} pending requests`}>
                    <h3>Pending join requests</h3>
                    {admin.requests.length === 0 ? (
                      <p className="meta mt-2">No pending requests.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-border">
                        {admin.requests.map((request) => (
                          <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                            <span className="break-words font-medium">{request.applicantName ?? request.applicantId}</span>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => void runAction(
                                  `approve-${request.id}`,
                                  'Join request approved.',
                                  () => service.approveRequest(organization.id, request.id),
                                )}
                                size="sm"
                              >
                                Accept
                              </Button>
                              <Button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => void runAction(
                                  `reject-${request.id}`,
                                  'Join request rejected.',
                                  () => service.rejectRequest(organization.id, request.id),
                                  {
                                    title: 'Reject request?',
                                    message: `Reject ${request.applicantName ?? 'this applicant'}'s request to join ${organization.name}?`,
                                    confirmLabel: 'Reject',
                                    destructive: true,
                                  },
                                )}
                                variant="outline" size="sm"
                              >
                                Reject
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section aria-label={`${organization.name} members`}>
                    <h3>Members</h3>
                    <ul className="mt-2 divide-y divide-border">
                      {admin.members.map((member) => (
                        <li key={member.userId} className="py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="break-words font-medium">{member.displayName ?? member.userId}</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="sr-only" htmlFor={`role-${organization.id}-${member.userId}`}>
                                Role for {member.displayName ?? member.userId}
                              </label>
                              <select
                                id={`role-${organization.id}-${member.userId}`}
                                aria-label={`Role for ${member.displayName ?? member.userId}`}
                                className="control w-auto text-sm sm:min-h-9 sm:py-1"
                                value={member.role}
                                disabled={busyAction !== null}
                                onChange={(event) => {
                                  if (isOrganizationRole(event.target.value)) {
                                    changeMemberRole(organization, member, event.target.value)
                                  }
                                }}
                              >
                                <option value="MEMBER">Member</option>
                                <option value="ORGANIZER">Organizer</option>
                                <option value="ORG_ADMIN">Org Admin</option>
                              </select>
                              {member.userId !== userId && (
                                <Button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() => void runAction(
                                    `remove-${member.userId}`,
                                    'Member removed from the organization.',
                                    () => service.removeMember(organization.id, member.userId),
                                    {
                                      title: 'Remove member?',
                                      message: `Remove ${member.displayName ?? member.userId} from ${organization.name}? Their event-team assignments there are removed too.`,
                                      confirmLabel: 'Remove member',
                                      destructive: true,
                                    },
                                  )}
                                  variant="outline-destructive" size="sm"
                                >
                                  Remove
                                </Button>
                              )}
                            </div>
                          </div>
                          <p className="meta mt-1">
                            Event-team assignments: {member.eventTeamAssignmentCount}
                            {member.ownsActiveEvents ? ' · Owns a draft or published event' : ''}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      </div>

      {dialog}
    </main>
  )
}
