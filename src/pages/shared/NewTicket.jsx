import DashboardLayout from '../../components/layout/DashboardLayout'
import Card from '../../components/ui/Card'
import NewTicketForm from '../../components/tickets/NewTicketForm'

export default function NewTicket() {
  return (
    <DashboardLayout title="Report an issue">
      <div className="max-w-xl">
        <Card className="p-6">
          <NewTicketForm />
        </Card>
      </div>
    </DashboardLayout>
  )
}
