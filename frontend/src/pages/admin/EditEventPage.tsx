import { useParams } from "react-router-dom";

export default function EditEventPage() {

  const { id } = useParams();

  return (
    <div>

      <h1 className="text-3xl font-bold">
        Edit Event
      </h1>

      <p className="mt-2 text-muted">
        Update existing event information.
      </p>

      <p className="mt-4 text-sm text-muted">
        Event ID: {id}
      </p>

    </div>
  );

}