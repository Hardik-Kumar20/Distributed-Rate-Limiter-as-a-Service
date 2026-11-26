import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";

import Layout from "../components/layout";
import { getApiKeys, deleteApiKey } from "../api/apiKey";
import { getApplicationById } from "../api/application";

import "../styles/dashboard.css";



function ApiKeys() {

    const { applicationId } = useParams();

    const [apiKeys, setApiKeys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [application, setApplication] = useState(null);

    useEffect(() => {
        loadApplication();
        loadApiKeys();
    }, [applicationId]);


    const navigate = useNavigate();

    async function loadApplication() {

        try {
    
            const response = await getApplicationById(applicationId);
    
            setApplication(response.data);
    
        } catch (err) {
    
            console.error(err);
    
        }
    
    }

    async function loadApiKeys() {
        try {

            const response = await getApiKeys(applicationId);

            setApiKeys(response.data);

        } catch (err) {

            console.error(err);

        } finally {

            setLoading(false);

        }
    }

    async function handleDelete(id) {

        const confirmed = window.confirm(
            "Delete this API Key?"
        );

        if (!confirmed) return;

        try {

            await deleteApiKey(id);

            await loadApiKeys();

        } catch (err) {

            console.error(err);

        }

    }

    return (
        <Layout>

            <h1 className="page-title">
                {application?.name || "Application"}
            </h1>

            <p className="page-subtitle">
                API Keys
            </p>


            <button
                className="back-btn"
                onClick={() => navigate("/applications")}
            >
                ← Back to Applications
            </button>

            {loading ? (

                <p>Loading...</p>

            ) : apiKeys.length === 0 ? (

                <div className="empty-state">
                    <h2>No API Keys Found</h2>
                </div>

            ) : (

                <table className="api-table">

                    <thead>

                        <tr>

                            <th>Name</th>

                            <th>Status</th>

                            <th>Last Used</th>

                            <th>Actions</th>

                        </tr>

                    </thead>

                    <tbody>

                        {apiKeys.map((key) => (

                            <tr key={key.id}>

                                <td>{key.name}</td>

                                <td>
                                    {key.is_active
                                        ? "Active"
                                        : "Inactive"}
                                </td>

                                <td>
                                    {key.last_used_at
                                        ? new Date(
                                              key.last_used_at
                                          ).toLocaleString()
                                        : "Never"}
                                </td>

                                <td>

                                    <button
                                        className="delete-btn"
                                        onClick={() =>
                                            handleDelete(key.id)
                                        }
                                    >
                                        Delete
                                    </button>

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            )}

        </Layout>
    );
}

export default ApiKeys;